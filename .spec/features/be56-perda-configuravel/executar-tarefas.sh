#!/usr/bin/env bash
# executar-tarefas.sh — gerado por `onp-spec plano be56-perda-configuravel` em 2026-12-12 17:11
# NÃO edite à mão: mudou tasks.md ou a config, regenere o plano.
#
# uso:
#   bash executar-tarefas.sh                  tudo (ondas → sequenciais → gate)
#   bash executar-tarefas.sh --faixa <id>     reexecuta UMA faixa (+ merge + gate)
#   bash executar-tarefas.sh --seq <T-xxx>    reexecuta UMA tarefa sequencial
#   bash executar-tarefas.sh --gate           só o gate (verify + audit)
#   bash executar-tarefas.sh --listar         mostra faixas, tarefas e estados
#   (acrescente --sem-gate para não rodar o gate ao final)
#
# resumo do que está rolando, a qualquer momento: onp-spec resumo be56-perda-configuravel
set -u
set -o pipefail

RUN_ID='your-magic-be56-perda-configuravel-mxko8ltj'
FEATURE='be56-perda-configuravel'
BASE_BRANCH='spec/be56-perda-configuravel'
ENGINE='.claude/skills/onp-spec-driven/scripts/onp-spec.mjs'
CLAUDE_FLAGS=(--permission-mode acceptEdits --allowedTools 'Bash(git add:*),Bash(git commit:*),Bash(git status:*),Bash(git diff:*),Bash(git log:*),Bash(node:*)')
STREAM_FLAGS=(--output-format stream-json --verbose)
FALHAS=""
COM_GATE=1
RESUMO_MODEL='claude-haiku-4-5'
RESUMO_PID=""

verde()    { printf '\033[32m%s\033[0m\n' "$*"; }
vermelho() { printf '\033[31m%s\033[0m\n' "$*"; }
amarelo()  { printf '\033[33m%s\033[0m\n' "$*"; }
info()     { printf '· %s\n' "$*"; }
falhar()   { vermelho "✘ $*"; exit 1; }

# eventos vão para o ledger GLOBAL (~/.onp-spec/painel/ledger.jsonl):
# um arquivo para todos os projetos, é o que o onp-spec resumo lê
evento() { node "$ENGINE" evento --run "$RUN_ID" "$@" >/dev/null 2>&1 || true; }

# ── ambiente (todos os modos passam por aqui) ────────────────────────
preparar_ambiente() {
  command -v git >/dev/null 2>&1 || falhar "git não encontrado"
  command -v node >/dev/null 2>&1 || falhar "node não encontrado"
  command -v claude >/dev/null 2>&1 || falhar "Claude Code CLI (claude) não encontrado — instale-o ou siga o modo manual em plano-execucao.md"
  TOPLEVEL=$(git rev-parse --show-toplevel 2>/dev/null) || falhar "fora de um repositório git"
  cd "$TOPLEVEL" || exit 1
  # artefatos recém-gerados pelo `onp-spec plano` são sujeira esperada:
  # se forem a ÚNICA sujeira, o script mesmo commita; qualquer outra, aborta
  if [ -n "$(git status --porcelain)" ]; then
    if [ -z "$(git status --porcelain | grep -v -e 'plano-execucao\.' -e 'plano\.json' -e 'executar-tarefas\.sh')" ]; then
      git add -A
      git commit -q -m "plano de execução: $FEATURE (artefatos gerados)"
      info "artefatos do plano commitados"
    else
      falhar "árvore suja além dos artefatos do plano — commite ou faça git stash antes (os worktrees partem do último commit)"
    fi
  fi
  git ls-files --error-unmatch -- '.spec/features/be56-perda-configuravel/spec.md' >/dev/null 2>&1 || falhar "spec.md não está commitada — os worktrees das faixas precisam dela no git"
  ATUAL=$(git rev-parse --abbrev-ref HEAD)
  [ "$ATUAL" != "HEAD" ] || falhar "HEAD destacado — troque para uma branch"
  if [ "$ATUAL" != "$BASE_BRANCH" ]; then
    if git show-ref --verify --quiet "refs/heads/$BASE_BRANCH"; then
      git checkout -q "$BASE_BRANCH" || falhar "não consegui trocar para $BASE_BRANCH"
    else
      git checkout -q -b "$BASE_BRANCH" || falhar "não consegui criar $BASE_BRANCH"
    fi
    info "branch de trabalho: $BASE_BRANCH (a partir de $ATUAL)"
  fi
  git worktree prune
  LOG_DIR="$(dirname "$TOPLEVEL")/onp-worktrees/your-magic-be56-perda-configuravel-logs"
  WT_BASE="$(dirname "$TOPLEVEL")/onp-worktrees/your-magic-be56-perda-configuravel"
  STREAMS_DIR="${ONP_SPEC_HOME:-$HOME/.onp-spec}/painel/streams/$RUN_ID"
  MERGE_LOCK="$TOPLEVEL/.git/onp-merge-$FEATURE.lock"
  mkdir -p "$LOG_DIR" "$STREAMS_DIR"
}

# worktree limpo mesmo depois de uma tentativa que falhou
preparar_worktree() { # $1=faixa $2=branch $3=worktree
  git worktree prune
  if [ -e "$3" ]; then git worktree remove --force "$3" >/dev/null 2>&1; rm -rf "$3"; fi
  if git show-ref --verify --quiet "refs/heads/$2"; then git branch -D "$2" >/dev/null 2>&1; fi
  git worktree add "$3" -b "$2" >/dev/null 2>&1 || { vermelho "✘ não consegui criar o worktree de $1 em $3"; return 1; }
  # git worktree NÃO leva node_modules (não é rastreado) — sem isto, o
  # agente headless não tem como instalar dependências (npm ci/install
  # não estão liberados para ele) e nunca roda os testes de verdade
  [ -d "$TOPLEVEL/node_modules" ] && ln -s "$TOPLEVEL/node_modules" "$3/node_modules"
}

tentativa() { # $1=faixa — conta reexecuções (vai para o ledger)
  local arq="$LOG_DIR/.tentativa-$1"
  local n=1
  [ -f "$arq" ] && n=$(( $(cat "$arq") + 1 ))
  printf "%s" "$n" > "$arq"
  printf "%s" "$n"
}

# uma tarefa = uma sessão claude headless com contexto limpo.
# o JSONL da sessão vira o stream da tarefa no ledger
rodar_tarefa() { # $1=escopo(faixa|seq) $2=T-xxx $3=prompt $4=modelo $5=esforço
  local chave="$1--$2"
  local stream="$STREAMS_DIR/$chave.jsonl"
  evento --tipo tarefa --tarefa "$2" --faixa "$1" --estado executando --stream "$chave"
  info "$2 — claude -p ($4 · $5) · stream: $chave"
  if claude -p "$3" --model "$4" --effort "$5" "${STREAM_FLAGS[@]}" "${CLAUDE_FLAGS[@]}" > "$stream" 2>>"$LOG_DIR/$1.log"; then
    evento --tipo tarefa --tarefa "$2" --faixa "$1" --estado concluida --stream "$chave"
    node "$ENGINE" stream-resumo "$RUN_ID" "$chave" 2>/dev/null || true
    return 0
  fi
  evento --tipo tarefa --tarefa "$2" --faixa "$1" --estado falhou --stream "$chave"
  node "$ENGINE" stream-resumo "$RUN_ID" "$chave" 2>/dev/null || true
  return 1
}

mesclar_faixa() { # $1=faixa $2=branch $3=worktree $4=exit-da-faixa
  if [ "$4" -ne 0 ]; then
    evento --tipo faixa --faixa "$1" --estado falhou
    vermelho "✘ $1 falhou (log: $LOG_DIR/$1.log) — worktree mantido para inspeção: $3"
    amarelo "  reexecute só ela: bash .spec/features/be56-perda-configuravel/executar-tarefas.sh --faixa $1"
    FALHAS="$FALHAS $1"; return 1
  fi
  evento --tipo faixa --faixa "$1" --estado mesclando
  # a sessão pode ter terminado sem erro (exit 0) e mesmo assim não ter
  # commitado nada (ex.: travou tentando instalar dependência não
  # liberada) — "git merge" de um branch sem commit novo dá "Already up
  # to date" e sai 0, o que pareceria sucesso; sem esta checagem, a
  # tarefa seria marcada [concluida] e o worktree apagado sem prova
  # nenhuma de que o trabalho existiu.
  if [ "$(git rev-list --count "$2" ^"$BASE_BRANCH" 2>/dev/null)" = "0" ]; then
    evento --tipo faixa --faixa "$1" --estado sem_commit
    vermelho "✘ $1 não gerou nenhum commit — a sessão terminou sem completar a tarefa (worktree mantido para inspeção: $3)"
    amarelo "  veja o log: $LOG_DIR/$1.log — reexecute só ela: bash .spec/features/be56-perda-configuravel/executar-tarefas.sh --faixa $1"
    FALHAS="$FALHAS $1"; return 1
  fi
  local falhou=0
  { flock -x 200
    if git merge --no-ff "$2" -m "merge $1 ($FEATURE)"; then
      git worktree remove --force "$3" >/dev/null 2>&1
      git branch -d "$2" >/dev/null 2>&1
      evento --tipo faixa --faixa "$1" --estado mesclada
      verde "✔ $1 mesclada em $BASE_BRANCH"
    else
      git merge --abort >/dev/null 2>&1
      evento --tipo faixa --faixa "$1" --estado conflito
      vermelho "✘ conflito ao mesclar $1 — resolva na mão: git merge $2 (worktree mantido: $3)"
      FALHAS="$FALHAS $1"
      falhou=1
    fi
  } 200>"$MERGE_LOCK"
  return "$falhou"
}

marcar_concluidas() { # $@=T-xxx
  for t in "$@"; do node "$ENGINE" tarefa "$FEATURE" "$t" concluida >/dev/null || true; done
}

# ── resumo geral de andamento: 1/min enquanto a execução roda ─────────
# escrito por IA (claude -p, sem ferramentas) com fallback do motor; vai
# para o terminal e para o ledger — o agente repassa o texto no chat.
gerar_resumo() {
  local ctx ia
  ctx=$(node "$ENGINE" resumo "$FEATURE" --contexto 2>/dev/null) || ctx=""
  [ -n "$ctx" ] || return 0
  ia=$(claude -p "Você narra, para o dono do produto, uma execução de tarefas de código em andamento. Estado mecânico:

$ctx

Escreva o RESUMO GERAL DE ANDAMENTO: um parágrafo único de 2 a 4 frases, em português simples, dizendo o que está acontecendo agora, o que já terminou, o que falhou e se o usuário precisa agir. Sem markdown, sem listas." --model "$RESUMO_MODEL" 2>/dev/null)
  if [ -n "$ia" ]; then
    node "$ENGINE" resumo "$FEATURE" --gravar --origem ia --texto "$ia" >/dev/null 2>&1 || true
    printf '\n📣 resumo (IA): %s\n' "$ia"
  else
    node "$ENGINE" resumo "$FEATURE" --gravar >/dev/null 2>&1 || true
    printf '\n📣 resumo: %s\n' "$(node "$ENGINE" resumo "$FEATURE" 2>/dev/null)"
  fi
}

# mata o loop E o sleep filho — senão o sleep herda o stdout e quem chamou
# o script via pipe fica esperando EOF por até 60s depois do exit
parar_resumos() {
  [ -n "$RESUMO_PID" ] || return 0
  command -v pkill >/dev/null 2>&1 && pkill -P "$RESUMO_PID" 2>/dev/null
  kill "$RESUMO_PID" 2>/dev/null
  RESUMO_PID=""
}

iniciar_resumos() {
  ( while :; do sleep 60; gerar_resumo; done ) &
  RESUMO_PID=$!
  # ao sair: para o loop e grava um último resumo (o estado final, do motor)
  trap 'parar_resumos; node "$ENGINE" resumo "$FEATURE" --gravar >/dev/null 2>&1 || true' EXIT
}

# ── faixa-1: T-205 ──
executar_faixa_1() {
  local WT="$WT_BASE-faixa-1"
  preparar_worktree 'faixa-1' 'spec/be56-perda-configuravel-faixa-1' "$WT" || return 1
  evento --tipo faixa --faixa 'faixa-1' --estado executando --tentativa "$(tentativa 'faixa-1')"
  : > "$LOG_DIR/faixa-1.log"
  (
    cd "$WT" || exit 9
    rodar_tarefa 'faixa-1' 'T-205' 'Você executa UMA tarefa da feature "be56-perda-configuravel" (fluxo onp-spec, spec-anchored).
Leia primeiro: .spec/features/be56-perda-configuravel/spec.md, .spec/features/be56-perda-configuravel/tasks.md e .spec/constituicao.md.

Sua tarefa (somente ela):
T-205 — "Corrigir o balão da contagem do saque piscando"
  critérios/refs: AC-537 (O balão da contagem não pisca), AC-538 (O tempo do saque vai à tela em segundos inteiros)
  arquivos permitidos (e seus testes): app/components/cave/loot-hint.tsx, app/game/vision.ts, __tests__/components/be56-balao-saque.test.tsx, __tests__/game/be56-tempo-saque.test.ts
  mensagem de commit: "T-205 be56-perda-configuravel: Corrigir o balão da contagem do saque piscando"

Regras inegociáveis:
- Todo critério de aceite referenciado vira teste com @spec:AC-xxx no título.
- NUNCA enfraqueça, pule (skip/todo) ou apague um teste para passar — teste pulado não é prova e o audit acusa.
- Rode os testes localmente com `node scripts/verify-tests.mjs` até passarem.
- NÃO edite tasks.md, NÃO rode onp-spec verify/audit e NÃO toque em outras tarefas — o orquestrador cuida disso.
- Ao final de CADA tarefa: `git add` só no que você tocou e um commit próprio.' 'claude-sonnet-5-5' medium
  ) >> "$LOG_DIR/faixa-1.log" 2>&1
  local st=$?
  mesclar_faixa 'faixa-1' 'spec/be56-perda-configuravel-faixa-1' "$WT" "$st" || return 1
  marcar_concluidas T-205
  return 0
}

# ── faixa-2: T-206 ──
executar_faixa_2() {
  local WT="$WT_BASE-faixa-2"
  preparar_worktree 'faixa-2' 'spec/be56-perda-configuravel-faixa-2' "$WT" || return 1
  evento --tipo faixa --faixa 'faixa-2' --estado executando --tentativa "$(tentativa 'faixa-2')"
  : > "$LOG_DIR/faixa-2.log"
  (
    cd "$WT" || exit 9
    rodar_tarefa 'faixa-2' 'T-206' 'Você executa UMA tarefa da feature "be56-perda-configuravel" (fluxo onp-spec, spec-anchored).
Leia primeiro: .spec/features/be56-perda-configuravel/spec.md, .spec/features/be56-perda-configuravel/tasks.md e .spec/constituicao.md.

Sua tarefa (somente ela):
T-206 — "Regra de saque no motor e no servidor"
  critérios/refs: AC-529 (A sala guarda a regra escolhida e a mostra no lobby), AC-530 (O servidor recusa regra inválida), AC-531 (Saque completo: todos os itens e, se marcado, materiais e industrial), AC-532 (Saque parcial: perde a porcentagem dos itens, sorteados), AC-533 (Saque parcial: materiais e industrial perdem a mesma porcentagem), AC-534 (Sem "Perder materiais", materiais e industrial ficam com o jogador), AC-535 (Sem saque: renasce com tudo e ninguém saqueia), AC-536 (Quem saqueia recebe o material industrial junto), AC-513 (Ao morrer, os itens e metade dos materiais vão para a lápide), AC-518 (F saqueia em 3 s: os materiais vêm e o painel da lápide abre)
  arquivos permitidos (e seus testes): app/types/loot.ts, app/types/cave.ts, app/game/cave.ts, app/game/grave.ts, app/game/health.ts, app/game/lobby.ts, app/lib/room-messages.ts, app/services/cave-session.ts, app/services/room-socket.ts, __tests__/game/be56-regra-saque.test.ts, __tests__/services/be56-sala-saque.test.ts, __tests__/game/be54-saque-lapide.test.ts, .spec/features/be54-saque-lapide/spec.md, .spec/features/be19-mapa-zonas/spec.md
  mensagem de commit: "T-206 be56-perda-configuravel: Regra de saque no motor e no servidor"

Regras inegociáveis:
- Todo critério de aceite referenciado vira teste com @spec:AC-xxx no título.
- NUNCA enfraqueça, pule (skip/todo) ou apague um teste para passar — teste pulado não é prova e o audit acusa.
- Rode os testes localmente com `node scripts/verify-tests.mjs` até passarem.
- NÃO edite tasks.md, NÃO rode onp-spec verify/audit e NÃO toque em outras tarefas — o orquestrador cuida disso.
- Ao final de CADA tarefa: `git add` só no que você tocou e um commit próprio.' 'claude-sonnet-5-5' medium
  ) >> "$LOG_DIR/faixa-2.log" 2>&1
  local st=$?
  mesclar_faixa 'faixa-2' 'spec/be56-perda-configuravel-faixa-2' "$WT" "$st" || return 1
  marcar_concluidas T-206
  return 0
}

# ── sequencial T-207 (fora da seleção do usuário) ──
executar_seq_T_207() {
  info 'sequencial T-207 — Tela: escolher a regra, tooltips e lobby'
  if rodar_tarefa seq 'T-207' 'Você executa UMA tarefa da feature "be56-perda-configuravel" (fluxo onp-spec, spec-anchored).
Leia primeiro: .spec/features/be56-perda-configuravel/spec.md, .spec/features/be56-perda-configuravel/tasks.md e .spec/constituicao.md.

Sua tarefa (somente ela):
T-207 — "Tela: escolher a regra, tooltips e lobby"
  critérios/refs: AC-525 (Ao criar a sala dá para escolher entre os três modos), AC-526 (Saque parcial pede a porcentagem), AC-527 (Sem saque esconde a caixa de materiais), AC-528 (Cada opção tem um tooltip com a regra), AC-529 (A sala guarda a regra escolhida e a mostra no lobby)
  arquivos permitidos (e seus testes): app/components/menu/create-room-card.tsx, app/components/menu/loot-rule-field.tsx, app/components/menu/info-tip.tsx, app/components/menu/home-screen.tsx, app/components/menu/lobby-screen.tsx, app/hooks/use-lobby.ts, __tests__/components/be56-criar-sala-saque.test.tsx, __tests__/components/be42-criar-sala-meta.test.tsx
  mensagem de commit: "T-207 be56-perda-configuravel: Tela: escolher a regra, tooltips e lobby"

Regras inegociáveis:
- Todo critério de aceite referenciado vira teste com @spec:AC-xxx no título.
- NUNCA enfraqueça, pule (skip/todo) ou apague um teste para passar — teste pulado não é prova e o audit acusa.
- Rode os testes localmente com `node scripts/verify-tests.mjs` até passarem.
- NÃO edite tasks.md, NÃO rode onp-spec verify/audit e NÃO toque em outras tarefas — o orquestrador cuida disso.
- Ao final de CADA tarefa: `git add` só no que você tocou e um commit próprio.' 'claude-sonnet-5-5' medium >> "$LOG_DIR/seq.log" 2>&1; then
    # commit de segurança se o agente esqueceu (rastreabilidade > perfeição)
    if [ -n "$(git status --porcelain)" ]; then
      git add -A && git commit -q -m 'T-207 be56-perda-configuravel: Tela: escolher a regra, tooltips e lobby (auto-commit do plano)'
    fi
    marcar_concluidas T-207
    verde "✔ T-207 concluída"
    return 0
  fi
  vermelho "✘ T-207 falhou (log: $LOG_DIR/seq.log)"
  amarelo "  reexecute só ela: bash .spec/features/be56-perda-configuravel/executar-tarefas.sh --seq T-207"
  FALHAS="$FALHAS T-207"
  return 1
}

# ── gate: quem decide é a máquina ────────────────────────────────────
rodar_gate() {
  echo
  info "gate: verify + audit --ci"
  evento --tipo gate --etapa inicio
  node "$ENGINE" verify "$FEATURE"
  local v=$?
  evento --tipo gate --etapa verify --exit "$v"
  node "$ENGINE" audit --ci
  AUDIT=$?
  evento --tipo gate --etapa audit --exit "$AUDIT"
  # fecha a contabilidade: status das tarefas + prova do verify no git
  if [ -n "$(git status --porcelain -- '.spec')" ]; then
    git add -A -- '.spec'
    git commit -q -m "$FEATURE: status das tarefas + prova do verify (plano)"
    info "status das tarefas e prova do verify commitados"
  fi
  return "$AUDIT"
}

encerrar() { # $1=escopo
  echo
  if [ -n "$FALHAS" ]; then vermelho "faixas/tarefas com falha:$FALHAS"; fi
  # sem gate não existe veredito: NUNCA anunciar alinhamento sem o audit
  if [ "$COM_GATE" -eq 0 ]; then
    evento --tipo fim --exit 1 --escopo "$1"
    if [ -z "$FALHAS" ]; then
      amarelo "○ trabalho de '$1' terminou SEM o gate (--sem-gate) — isto NÃO é prova de nada"
      amarelo "  para o veredito: bash .spec/features/be56-perda-configuravel/executar-tarefas.sh --gate"
      exit 0
    fi
    vermelho "e ainda há falhas — conserte e rode o gate"
    exit 1
  fi
  rodar_gate
  local audit=$?
  if [ "$audit" -eq 0 ] && [ -z "$FALHAS" ]; then
    evento --tipo fim --exit 0 --escopo "$1"
    verde "✔ plano concluído — especificação e código alinhados (audit exit 0) na branch $BASE_BRANCH"
    info "próximo passo: revise e leve para a main quando quiser (git merge $BASE_BRANCH)"
    exit 0
  fi
  evento --tipo fim --exit 1 --escopo "$1"
  vermelho "plano terminou com pendências — leia a saída do audit acima e os logs em $LOG_DIR"
  amarelo "dica: reexecute só o que falhou (--faixa <id> / --seq <T-xxx>)"
  exit 1
}

executar_tudo() {
  evento --tipo inicio --escopo tudo
  iniciar_resumos
  info "logs em: $LOG_DIR"
  info "resumo geral de andamento: a cada 1 min aqui no terminal (e via: onp-spec resumo)"
  # onda 1: faixa-1 ∥ faixa-2
  info "onda 1: faixa-1 ∥ faixa-2 — janelas limpas em paralelo"
  executar_faixa_1 & PID_FAIXA_1=$!
  executar_faixa_2 & PID_FAIXA_2=$!
  wait "$PID_FAIXA_1" || true
  wait "$PID_FAIXA_2" || true
  executar_seq_T_207 || true
  encerrar tudo
}

listar() {
  echo "execução: $RUN_ID (feature $FEATURE, branch $BASE_BRANCH)"
  echo "  faixa-1  onda 1  T-205"
  echo "  faixa-2  onda 1  T-206"
  echo "  seq       T-207 (sequencial)"
  echo
  echo "reexecutar uma faixa:    --faixa <id>"
  echo "reexecutar sequencial:   --seq <T-xxx>"
  echo "só o gate:               --gate"
}

MODO="tudo"
ALVO=""
while [ $# -gt 0 ]; do
  case "$1" in
    --listar) MODO="listar" ;;
    --gate) MODO="gate" ;;
    --sem-gate) COM_GATE=0 ;;
    --faixa) MODO="faixa"; ALVO="${2:-}"; shift ;;
    --seq) MODO="seq"; ALVO="${2:-}"; shift ;;
    -h|--help) sed -n "2,14p" "$0"; exit 0 ;;
    *) vermelho "argumento desconhecido: $1"; sed -n "2,14p" "$0"; exit 2 ;;
  esac
  shift
done

if [ "$MODO" = "listar" ]; then listar; exit 0; fi

preparar_ambiente

case "$MODO" in
  tudo) executar_tudo ;;
  gate) COM_GATE=1; iniciar_resumos; encerrar gate ;;
  faixa)
    case "$ALVO" in
      faixa-1) evento --tipo inicio --escopo "faixa:faixa-1"; iniciar_resumos; executar_faixa_1 || true; encerrar "faixa:faixa-1" ;;
      faixa-2) evento --tipo inicio --escopo "faixa:faixa-2"; iniciar_resumos; executar_faixa_2 || true; encerrar "faixa:faixa-2" ;;
      *) falhar "faixa desconhecida: '$ALVO' — veja as disponíveis com --listar" ;;
    esac ;;
  seq)
    case "$ALVO" in
      T-207) evento --tipo inicio --escopo "seq:T-207"; iniciar_resumos; executar_seq_T_207 || true; encerrar "seq:T-207" ;;
      *) falhar "tarefa sequencial desconhecida: '$ALVO' — veja as disponíveis com --listar" ;;
    esac ;;
esac
