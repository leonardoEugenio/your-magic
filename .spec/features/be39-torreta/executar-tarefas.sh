#!/usr/bin/env bash
# executar-tarefas.sh — gerado por `onp-spec plano be39-torreta` em 2026-12-01 02:40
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
# resumo do que está rolando, a qualquer momento: onp-spec resumo be39-torreta
set -u
set -o pipefail

RUN_ID='your-magic-be39-torreta-be39-torreta-mx43baff'
FEATURE='be39-torreta'
BASE_BRANCH='spec/be39-torreta'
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
  git ls-files --error-unmatch -- '.spec/features/be39-torreta/spec.md' >/dev/null 2>&1 || falhar "spec.md não está commitada — os worktrees das faixas precisam dela no git"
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
  LOG_DIR="$(dirname "$TOPLEVEL")/onp-worktrees/your-magic-be39-torreta-be39-torreta-logs"
  WT_BASE="$(dirname "$TOPLEVEL")/onp-worktrees/your-magic-be39-torreta-be39-torreta"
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
    amarelo "  reexecute só ela: bash .spec/features/be39-torreta/executar-tarefas.sh --faixa $1"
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
    amarelo "  veja o log: $LOG_DIR/$1.log — reexecute só ela: bash .spec/features/be39-torreta/executar-tarefas.sh --faixa $1"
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

# ── faixa-1: T-160 ──
executar_faixa_1() {
  local WT="$WT_BASE-faixa-1"
  preparar_worktree 'faixa-1' 'spec/be39-torreta-faixa-1' "$WT" || return 1
  evento --tipo faixa --faixa 'faixa-1' --estado executando --tentativa "$(tentativa 'faixa-1')"
  : > "$LOG_DIR/faixa-1.log"
  (
    cd "$WT" || exit 9
    rodar_tarefa 'faixa-1' 'T-160' 'Você executa UMA tarefa da feature "be39-torreta" (fluxo onp-spec, spec-anchored).
Leia primeiro: .spec/features/be39-torreta/spec.md, .spec/features/be39-torreta/tasks.md e .spec/constituicao.md.

Sua tarefa (somente ela):
T-160 — "Sons da torreta: tiro único de metralhadora e recarga"
  critérios/refs: AC-404 (Os sons de tiro e de recarga existem no catálogo de sons)
  arquivos permitidos (e seus testes): public/sounds, app/lib/sound-catalog.ts, app/types/sound.ts, .claude/skills/gerar-audio/efeitos.json, .claude/skills/gerar-audio/biblioteca, .claude/skills/gerar-audio/prontos, __tests__/lib/be39-sons-torreta.test.ts
  mensagem de commit: "T-160 be39-torreta: Sons da torreta: tiro único de metralhadora e recarga"

Regras inegociáveis:
- Todo critério de aceite referenciado vira teste com @spec:AC-xxx no título.
- NUNCA enfraqueça, pule (skip/todo) ou apague um teste para passar — teste pulado não é prova e o audit acusa.
- Rode os testes localmente com `node scripts/verify-tests.mjs` até passarem.
- NÃO edite tasks.md, NÃO rode onp-spec verify/audit e NÃO toque em outras tarefas — o orquestrador cuida disso.
- Ao final de CADA tarefa: `git add` só no que você tocou e um commit próprio.' 'claude-sonnet-5-5' medium
  ) >> "$LOG_DIR/faixa-1.log" 2>&1
  local st=$?
  mesclar_faixa 'faixa-1' 'spec/be39-torreta-faixa-1' "$WT" "$st" || return 1
  marcar_concluidas T-160
  return 0
}

# ── faixa-2: T-162 ──
executar_faixa_2() {
  local WT="$WT_BASE-faixa-2"
  preparar_worktree 'faixa-2' 'spec/be39-torreta-faixa-2' "$WT" || return 1
  evento --tipo faixa --faixa 'faixa-2' --estado executando --tentativa "$(tentativa 'faixa-2')"
  : > "$LOG_DIR/faixa-2.log"
  (
    cd "$WT" || exit 9
    rodar_tarefa 'faixa-2' 'T-162' 'Você executa UMA tarefa da feature "be39-torreta" (fluxo onp-spec, spec-anchored).
Leia primeiro: .spec/features/be39-torreta/spec.md, .spec/features/be39-torreta/tasks.md e .spec/constituicao.md.

Sua tarefa (somente ela):
T-162 — "Arte da torreta: base por time, cano e ícone"
  critérios/refs: AC-402 (A torreta aparece no mapa, por time, com o cano no ângulo do servidor), AC-403 (A torreta tem ícone próprio na loja e no inventário)
  arquivos permitidos (e seus testes): .claude/skills/pixel-art/arte/construcoes/torreta.mjs, .claude/skills/pixel-art/arte/itens/itens.mjs, public/sprites/construcoes, public/sprites/itens, .claude/skills/pixel-art/prontos, .claude/skills/pixel-art/previa, __tests__/lib/be39-torreta-arte.test.ts
  mensagem de commit: "T-162 be39-torreta: Arte da torreta: base por time, cano e ícone"

Regras inegociáveis:
- Todo critério de aceite referenciado vira teste com @spec:AC-xxx no título.
- NUNCA enfraqueça, pule (skip/todo) ou apague um teste para passar — teste pulado não é prova e o audit acusa.
- Rode os testes localmente com `node scripts/verify-tests.mjs` até passarem.
- NÃO edite tasks.md, NÃO rode onp-spec verify/audit e NÃO toque em outras tarefas — o orquestrador cuida disso.
- Ao final de CADA tarefa: `git add` só no que você tocou e um commit próprio.' 'claude-sonnet-5-5' medium
  ) >> "$LOG_DIR/faixa-2.log" 2>&1
  local st=$?
  mesclar_faixa 'faixa-2' 'spec/be39-torreta-faixa-2' "$WT" "$st" || return 1
  marcar_concluidas T-162
  return 0
}

# ── sequencial T-161 (fora da seleção do usuário) ──
executar_seq_T_161() {
  info 'sequencial T-161 — Regras da torreta no motor, na loja e na tecla F'
  if rodar_tarefa seq 'T-161' 'Você executa UMA tarefa da feature "be39-torreta" (fluxo onp-spec, spec-anchored).
Leia primeiro: .spec/features/be39-torreta/spec.md, .spec/features/be39-torreta/tasks.md e .spec/constituicao.md.

Sua tarefa (somente ela):
T-161 — "Regras da torreta no motor, na loja e na tecla F"
  critérios/refs: AC-390 (A loja vende a torreta com o preço e os números da tabela), AC-391 (Comprar a torreta põe ela na barra; sem saldo, nada é cobrado), AC-392 (Clicar com a torreta na mão a coloca na célula, com 50 tiros), AC-393 (A torreta é uma construção: bloqueia o corpo e cai com dano inimigo), AC-394 (Só o inimigo vivo, à vista e no alcance vira alvo), AC-395 (Aquisição e rotação: mira antes de atirar), AC-396 (Rajada de 4 tiros a cada 150 ms, depois 1000 ms de espera), AC-397 (Taxa de acerto e dispersão decidem para onde vai cada bala), AC-398 (A bala da torreta tira 8 de vida de inimigo e conta como projétil), AC-399 (Cada tiro toca o som de metralhadora e a bala é a da pistola), AC-401 (F perto da própria torreta recarrega 50 tiros)
  arquivos permitidos (e seus testes): app/game/turret.ts, app/game/turret-catalog.ts, app/types/turret.ts, app/types/structure.ts, app/types/cave.ts, app/types/shop.ts, app/types/weapon.ts, app/types/notice.ts, app/game/shop-catalog.ts, app/game/cave.ts, app/game/structures.ts, app/game/projectile.ts, app/game/health.ts, app/game/vision.ts, app/lib/notice-info.ts, app/lib/room-messages.ts, app/lib/death-info.ts, app/services/cave-session.ts, app/services/game-messages.ts, __tests__/game/be39-torreta.test.ts
  mensagem de commit: "T-161 be39-torreta: Regras da torreta no motor, na loja e na tecla F"

Regras inegociáveis:
- Todo critério de aceite referenciado vira teste com @spec:AC-xxx no título.
- NUNCA enfraqueça, pule (skip/todo) ou apague um teste para passar — teste pulado não é prova e o audit acusa.
- Rode os testes localmente com `node scripts/verify-tests.mjs` até passarem.
- NÃO edite tasks.md, NÃO rode onp-spec verify/audit e NÃO toque em outras tarefas — o orquestrador cuida disso.
- Ao final de CADA tarefa: `git add` só no que você tocou e um commit próprio.' 'claude-sonnet-5-5' high >> "$LOG_DIR/seq.log" 2>&1; then
    # commit de segurança se o agente esqueceu (rastreabilidade > perfeição)
    if [ -n "$(git status --porcelain)" ]; then
      git add -A && git commit -q -m 'T-161 be39-torreta: Regras da torreta no motor, na loja e na tecla F (auto-commit do plano)'
    fi
    marcar_concluidas T-161
    verde "✔ T-161 concluída"
    return 0
  fi
  vermelho "✘ T-161 falhou (log: $LOG_DIR/seq.log)"
  amarelo "  reexecute só ela: bash .spec/features/be39-torreta/executar-tarefas.sh --seq T-161"
  FALHAS="$FALHAS T-161"
  return 1
}

# ── sequencial T-163 (fora da seleção do usuário) ──
executar_seq_T_163() {
  info 'sequencial T-163 — Torreta na tela: base, cano girando, bala e convite de recarga'
  if rodar_tarefa seq 'T-163' 'Você executa UMA tarefa da feature "be39-torreta" (fluxo onp-spec, spec-anchored).
Leia primeiro: .spec/features/be39-torreta/spec.md, .spec/features/be39-torreta/tasks.md e .spec/constituicao.md.

Sua tarefa (somente ela):
T-163 — "Torreta na tela: base, cano girando, bala e convite de recarga"
  critérios/refs: AC-399 (Cada tiro toca o som de metralhadora e a bala é a da pistola), AC-400 (Perto da própria torreta aparece o convite de recarga), AC-402 (A torreta aparece no mapa, por time, com o cano no ângulo do servidor), AC-403 (A torreta tem ícone próprio na loja e no inventário)
  arquivos permitidos (e seus testes): app/lib/turret-scene.ts, app/lib/cave-scene.ts, app/lib/structure-art.ts, app/lib/weapon-art.ts, app/components/cave/projectile-sprite.tsx, app/components/cave/status-bars.tsx, app/components/cave/turret-reload-hint.tsx, __tests__/lib/be39-torreta-tela.test.tsx
  mensagem de commit: "T-163 be39-torreta: Torreta na tela: base, cano girando, bala e convite de recarga"

Regras inegociáveis:
- Todo critério de aceite referenciado vira teste com @spec:AC-xxx no título.
- NUNCA enfraqueça, pule (skip/todo) ou apague um teste para passar — teste pulado não é prova e o audit acusa.
- Rode os testes localmente com `node scripts/verify-tests.mjs` até passarem.
- NÃO edite tasks.md, NÃO rode onp-spec verify/audit e NÃO toque em outras tarefas — o orquestrador cuida disso.
- Ao final de CADA tarefa: `git add` só no que você tocou e um commit próprio.' 'claude-sonnet-5-5' medium >> "$LOG_DIR/seq.log" 2>&1; then
    # commit de segurança se o agente esqueceu (rastreabilidade > perfeição)
    if [ -n "$(git status --porcelain)" ]; then
      git add -A && git commit -q -m 'T-163 be39-torreta: Torreta na tela: base, cano girando, bala e convite de recarga (auto-commit do plano)'
    fi
    marcar_concluidas T-163
    verde "✔ T-163 concluída"
    return 0
  fi
  vermelho "✘ T-163 falhou (log: $LOG_DIR/seq.log)"
  amarelo "  reexecute só ela: bash .spec/features/be39-torreta/executar-tarefas.sh --seq T-163"
  FALHAS="$FALHAS T-163"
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
      amarelo "  para o veredito: bash .spec/features/be39-torreta/executar-tarefas.sh --gate"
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
  executar_seq_T_161 || true
  executar_seq_T_163 || true
  encerrar tudo
}

listar() {
  echo "execução: $RUN_ID (feature $FEATURE, branch $BASE_BRANCH)"
  echo "  faixa-1  onda 1  T-160"
  echo "  faixa-2  onda 1  T-162"
  echo "  seq       T-161 (sequencial)"
  echo "  seq       T-163 (sequencial)"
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
      T-161) evento --tipo inicio --escopo "seq:T-161"; iniciar_resumos; executar_seq_T_161 || true; encerrar "seq:T-161" ;;
      T-163) evento --tipo inicio --escopo "seq:T-163"; iniciar_resumos; executar_seq_T_163 || true; encerrar "seq:T-163" ;;
      *) falhar "tarefa sequencial desconhecida: '$ALVO' — veja as disponíveis com --listar" ;;
    esac ;;
esac
