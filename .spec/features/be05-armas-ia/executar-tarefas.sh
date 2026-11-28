#!/usr/bin/env bash
# executar-tarefas.sh — gerado por `onp-spec plano be05-armas-ia` em 2026-11-28 06:31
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
# resumo do que está rolando, a qualquer momento: onp-spec resumo be05-armas-ia
set -u
set -o pipefail

RUN_ID='your-magic-be05-be05-armas-ia-mx018hti'
FEATURE='be05-armas-ia'
BASE_BRANCH='spec/be05-armas-ia'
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
  git ls-files --error-unmatch -- '.spec/features/be05-armas-ia/spec.md' >/dev/null 2>&1 || falhar "spec.md não está commitada — os worktrees das faixas precisam dela no git"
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
  LOG_DIR="$(dirname "$TOPLEVEL")/onp-worktrees/your-magic-be05-be05-armas-ia-logs"
  WT_BASE="$(dirname "$TOPLEVEL")/onp-worktrees/your-magic-be05-be05-armas-ia"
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
    amarelo "  reexecute só ela: bash .spec/features/be05-armas-ia/executar-tarefas.sh --faixa $1"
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
    amarelo "  veja o log: $LOG_DIR/$1.log — reexecute só ela: bash .spec/features/be05-armas-ia/executar-tarefas.sh --faixa $1"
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

# ── faixa-1: T-017 ──
executar_faixa_1() {
  local WT="$WT_BASE-faixa-1"
  preparar_worktree 'faixa-1' 'spec/be05-armas-ia-faixa-1' "$WT" || return 1
  evento --tipo faixa --faixa 'faixa-1' --estado executando --tentativa "$(tentativa 'faixa-1')"
  : > "$LOG_DIR/faixa-1.log"
  (
    cd "$WT" || exit 9
    rodar_tarefa 'faixa-1' 'T-017' 'Você executa UMA tarefa da feature "be05-armas-ia" (fluxo onp-spec, spec-anchored).
Leia primeiro: .spec/features/be05-armas-ia/spec.md, .spec/features/be05-armas-ia/tasks.md e .spec/constituicao.md.

Sua tarefa (somente ela):
T-017 — "Regras da arma: ajustar aos limites e piso de preço"
  critérios/refs: AC-054 (Valores fora do limite são ajustados), AC-055 (O preço nunca fica abaixo do piso do servidor), AC-056 (Quanto mais longe do soco, maior o piso)
  arquivos permitidos (e seus testes): app/game/weapon.ts, __tests__/game/weapon.test.ts
  mensagem de commit: "T-017 be05-armas-ia: Regras da arma: ajustar aos limites e piso de preço"

Regras inegociáveis:
- Todo critério de aceite referenciado vira teste com @spec:AC-xxx no título.
- NUNCA enfraqueça, pule (skip/todo) ou apague um teste para passar — teste pulado não é prova e o audit acusa.
- Rode os testes localmente com `node scripts/verify-tests.mjs` até passarem.
- NÃO edite tasks.md, NÃO rode onp-spec verify/audit e NÃO toque em outras tarefas — o orquestrador cuida disso.
- Ao final de CADA tarefa: `git add` só no que você tocou e um commit próprio.' 'claude-sonnet-5-5' medium
  ) >> "$LOG_DIR/faixa-1.log" 2>&1
  local st=$?
  mesclar_faixa 'faixa-1' 'spec/be05-armas-ia-faixa-1' "$WT" "$st" || return 1
  marcar_concluidas T-017
  return 0
}

# ── faixa-2: T-018 ──
executar_faixa_2() {
  local WT="$WT_BASE-faixa-2"
  preparar_worktree 'faixa-2' 'spec/be05-armas-ia-faixa-2' "$WT" || return 1
  evento --tipo faixa --faixa 'faixa-2' --estado executando --tentativa "$(tentativa 'faixa-2')"
  : > "$LOG_DIR/faixa-2.log"
  (
    cd "$WT" || exit 9
    rodar_tarefa 'faixa-2' 'T-018' 'Você executa UMA tarefa da feature "be05-armas-ia" (fluxo onp-spec, spec-anchored).
Leia primeiro: .spec/features/be05-armas-ia/spec.md, .spec/features/be05-armas-ia/tasks.md e .spec/constituicao.md.

Sua tarefa (somente ela):
T-018 — "Regras da caverna: arma na barra, construção, alcance e intervalo"
  critérios/refs: AC-043 (Com pontos suficientes, a arma vai para a barra e para a mão), AC-049 (Sem pontos, a arma fica em construção com barra de progresso), AC-050 (Quebrar parede enche a arma em construção), AC-051 (Ao completar, a arma fica pronta e vai para a mão), AC-052 (Arma em construção selecionada não bate), AC-053 (Várias em construção: enche a mais à esquerda primeiro), AC-059 (O alcance da arma quebra a primeira parede no caminho), AC-060 (O intervalo da arma vale entre golpes)
  arquivos permitidos (e seus testes): app/game/cave.ts, app/game/vision.ts, __tests__/game/cave-forge.test.ts, __tests__/game/cave.test.ts, __tests__/game/vision.test.ts
  mensagem de commit: "T-018 be05-armas-ia: Regras da caverna: arma na barra, construção, alcance e intervalo"

Regras inegociáveis:
- Todo critério de aceite referenciado vira teste com @spec:AC-xxx no título.
- NUNCA enfraqueça, pule (skip/todo) ou apague um teste para passar — teste pulado não é prova e o audit acusa.
- Rode os testes localmente com `node scripts/verify-tests.mjs` até passarem.
- NÃO edite tasks.md, NÃO rode onp-spec verify/audit e NÃO toque em outras tarefas — o orquestrador cuida disso.
- Ao final de CADA tarefa: `git add` só no que você tocou e um commit próprio.' 'claude-sonnet-5-5' high
  ) >> "$LOG_DIR/faixa-2.log" 2>&1
  local st=$?
  mesclar_faixa 'faixa-2' 'spec/be05-armas-ia-faixa-2' "$WT" "$st" || return 1
  marcar_concluidas T-018
  return 0
}

# ── faixa-3: T-019 ──
executar_faixa_3() {
  local WT="$WT_BASE-faixa-3"
  preparar_worktree 'faixa-3' 'spec/be05-armas-ia-faixa-3' "$WT" || return 1
  evento --tipo faixa --faixa 'faixa-3' --estado executando --tentativa "$(tentativa 'faixa-3')"
  : > "$LOG_DIR/faixa-3.log"
  (
    cd "$WT" || exit 9
    rodar_tarefa 'faixa-3' 'T-019' 'Você executa UMA tarefa da feature "be05-armas-ia" (fluxo onp-spec, spec-anchored).
Leia primeiro: .spec/features/be05-armas-ia/spec.md, .spec/features/be05-armas-ia/tasks.md e .spec/constituicao.md.

Sua tarefa (somente ela):
T-019 — "Gerador de armas: Gemini e gerador falso"
  critérios/refs: AC-046 (Falha da IA não gasta nada), AC-057 (A IA recebe o prompt, as regras e o esquema da arma), AC-058 (Sem chave do Gemini, criar arma falha sem derrubar o servidor)
  arquivos permitidos (e seus testes): app/services/weapon-generator.ts, __tests__/services/weapon-generator.test.ts, .env.example, .env.test
  mensagem de commit: "T-019 be05-armas-ia: Gerador de armas: Gemini e gerador falso"

Regras inegociáveis:
- Todo critério de aceite referenciado vira teste com @spec:AC-xxx no título.
- NUNCA enfraqueça, pule (skip/todo) ou apague um teste para passar — teste pulado não é prova e o audit acusa.
- Rode os testes localmente com `node scripts/verify-tests.mjs` até passarem.
- NÃO edite tasks.md, NÃO rode onp-spec verify/audit e NÃO toque em outras tarefas — o orquestrador cuida disso.
- Ao final de CADA tarefa: `git add` só no que você tocou e um commit próprio.' 'claude-sonnet-5-5' medium
  ) >> "$LOG_DIR/faixa-3.log" 2>&1
  local st=$?
  mesclar_faixa 'faixa-3' 'spec/be05-armas-ia-faixa-3' "$WT" "$st" || return 1
  marcar_concluidas T-019
  return 0
}

# ── faixa-4: T-021 ──
executar_faixa_4() {
  local WT="$WT_BASE-faixa-4"
  preparar_worktree 'faixa-4' 'spec/be05-armas-ia-faixa-4' "$WT" || return 1
  evento --tipo faixa --faixa 'faixa-4' --estado executando --tentativa "$(tentativa 'faixa-4')"
  : > "$LOG_DIR/faixa-4.log"
  (
    cd "$WT" || exit 9
    rodar_tarefa 'faixa-4' 'T-021' 'Você executa UMA tarefa da feature "be05-armas-ia" (fluxo onp-spec, spec-anchored).
Leia primeiro: .spec/features/be05-armas-ia/spec.md, .spec/features/be05-armas-ia/tasks.md e .spec/constituicao.md.

Sua tarefa (somente ela):
T-021 — "Tela: forja, barra com progresso e detalhes, mão e brilho roxo"
  critérios/refs: AC-043 (Com pontos suficientes, a arma vai para a barra e para a mão), AC-044 (Arma concluída faz uma animação roxa), AC-045 (Enquanto a IA trabalha, a forja espera), AC-046 (Falha da IA não gasta nada), AC-047 (Barra sem espaço livre não chama a IA), AC-048 (Digitar na forja não mexe o boneco), AC-049 (Sem pontos, a arma fica em construção com barra de progresso), AC-051 (Ao completar, a arma fica pronta e vai para a mão), AC-061 (O espaço mostra os detalhes da arma), AC-062 (A mão mostra o desenho do tipo da arma), AC-063 (O placar se chama "Pontos de matéria")
  arquivos permitidos (e seus testes): app/components/cave/weapon-forge.tsx, app/components/cave/weapon-bar.tsx, app/components/cave/player-sprite.tsx, app/components/cave/cave-hud.tsx, app/components/cave/cave-view.tsx, app/hooks/use-room.ts, app/hooks/use-move-keys.ts, app/globals.css, __tests__/components/weapon-bar.test.tsx, __tests__/components/player-sprite.test.tsx
  mensagem de commit: "T-021 be05-armas-ia: Tela: forja, barra com progresso e detalhes, mão e brilho roxo"

Regras inegociáveis:
- Todo critério de aceite referenciado vira teste com @spec:AC-xxx no título.
- NUNCA enfraqueça, pule (skip/todo) ou apague um teste para passar — teste pulado não é prova e o audit acusa.
- Rode os testes localmente com `node scripts/verify-tests.mjs` até passarem.
- NÃO edite tasks.md, NÃO rode onp-spec verify/audit e NÃO toque em outras tarefas — o orquestrador cuida disso.
- Ao final de CADA tarefa: `git add` só no que você tocou e um commit próprio.' 'claude-sonnet-5-5' high
  ) >> "$LOG_DIR/faixa-4.log" 2>&1
  local st=$?
  mesclar_faixa 'faixa-4' 'spec/be05-armas-ia-faixa-4' "$WT" "$st" || return 1
  marcar_concluidas T-021
  return 0
}

# ── sequencial T-016 (fora da seleção do usuário) ──
executar_seq_T_016() {
  info 'sequencial T-016 — Contrato: campos da arma, tipos e mensagens'
  if rodar_tarefa seq 'T-016' 'Você executa UMA tarefa da feature "be05-armas-ia" (fluxo onp-spec, spec-anchored).
Leia primeiro: .spec/features/be05-armas-ia/spec.md, .spec/features/be05-armas-ia/tasks.md e .spec/constituicao.md.

Sua tarefa (somente ela):
T-016 — "Contrato: campos da arma, tipos e mensagens"
  critérios/refs: AC-054 (Valores fora do limite são ajustados), AC-057 (A IA recebe o prompt, as regras e o esquema da arma)
  arquivos permitidos (e seus testes): app/lib/weapon-fields.ts, app/lib/weapon-schema.ts, app/types/weapon.ts, app/types/cave.ts, app/lib/room-messages.ts, app/game/cave.ts, app/game/vision.ts, __tests__/game/vision.test.ts
  mensagem de commit: "T-016 be05-armas-ia: Contrato: campos da arma, tipos e mensagens"

Regras inegociáveis:
- Todo critério de aceite referenciado vira teste com @spec:AC-xxx no título.
- NUNCA enfraqueça, pule (skip/todo) ou apague um teste para passar — teste pulado não é prova e o audit acusa.
- Rode os testes localmente com `node scripts/verify-tests.mjs` até passarem.
- NÃO edite tasks.md, NÃO rode onp-spec verify/audit e NÃO toque em outras tarefas — o orquestrador cuida disso.
- Ao final de CADA tarefa: `git add` só no que você tocou e um commit próprio.' 'claude-sonnet-5-5' high >> "$LOG_DIR/seq.log" 2>&1; then
    # commit de segurança se o agente esqueceu (rastreabilidade > perfeição)
    if [ -n "$(git status --porcelain)" ]; then
      git add -A && git commit -q -m 'T-016 be05-armas-ia: Contrato: campos da arma, tipos e mensagens (auto-commit do plano)'
    fi
    marcar_concluidas T-016
    verde "✔ T-016 concluída"
    return 0
  fi
  vermelho "✘ T-016 falhou (log: $LOG_DIR/seq.log)"
  amarelo "  reexecute só ela: bash .spec/features/be05-armas-ia/executar-tarefas.sh --seq T-016"
  FALHAS="$FALHAS T-016"
  return 1
}

# ── sequencial T-020 (fora da seleção do usuário) ──
executar_seq_T_020() {
  info 'sequencial T-020 — Servidor: pedido de arma pelo WebSocket'
  if rodar_tarefa seq 'T-020' 'Você executa UMA tarefa da feature "be05-armas-ia" (fluxo onp-spec, spec-anchored).
Leia primeiro: .spec/features/be05-armas-ia/spec.md, .spec/features/be05-armas-ia/tasks.md e .spec/constituicao.md.

Sua tarefa (somente ela):
T-020 — "Servidor: pedido de arma pelo WebSocket"
  critérios/refs: AC-043 (Com pontos suficientes, a arma vai para a barra e para a mão), AC-046 (Falha da IA não gasta nada), AC-047 (Barra sem espaço livre não chama a IA), AC-058 (Sem chave do Gemini, criar arma falha sem derrubar o servidor)
  arquivos permitidos (e seus testes): app/services/cave-session.ts, app/services/room-socket.ts, __tests__/services/forge-socket.test.ts
  mensagem de commit: "T-020 be05-armas-ia: Servidor: pedido de arma pelo WebSocket"

Regras inegociáveis:
- Todo critério de aceite referenciado vira teste com @spec:AC-xxx no título.
- NUNCA enfraqueça, pule (skip/todo) ou apague um teste para passar — teste pulado não é prova e o audit acusa.
- Rode os testes localmente com `node scripts/verify-tests.mjs` até passarem.
- NÃO edite tasks.md, NÃO rode onp-spec verify/audit e NÃO toque em outras tarefas — o orquestrador cuida disso.
- Ao final de CADA tarefa: `git add` só no que você tocou e um commit próprio.' 'claude-sonnet-5-5' medium >> "$LOG_DIR/seq.log" 2>&1; then
    # commit de segurança se o agente esqueceu (rastreabilidade > perfeição)
    if [ -n "$(git status --porcelain)" ]; then
      git add -A && git commit -q -m 'T-020 be05-armas-ia: Servidor: pedido de arma pelo WebSocket (auto-commit do plano)'
    fi
    marcar_concluidas T-020
    verde "✔ T-020 concluída"
    return 0
  fi
  vermelho "✘ T-020 falhou (log: $LOG_DIR/seq.log)"
  amarelo "  reexecute só ela: bash .spec/features/be05-armas-ia/executar-tarefas.sh --seq T-020"
  FALHAS="$FALHAS T-020"
  return 1
}

# ── sequencial T-022 (fora da seleção do usuário) ──
executar_seq_T_022() {
  info 'sequencial T-022 — E2E da forja e textos de pontos de matéria'
  if rodar_tarefa seq 'T-022' 'Você executa UMA tarefa da feature "be05-armas-ia" (fluxo onp-spec, spec-anchored).
Leia primeiro: .spec/features/be05-armas-ia/spec.md, .spec/features/be05-armas-ia/tasks.md e .spec/constituicao.md.

Sua tarefa (somente ela):
T-022 — "E2E da forja e textos de pontos de matéria"
  critérios/refs: AC-043 (Com pontos suficientes, a arma vai para a barra e para a mão), AC-044 (Arma concluída faz uma animação roxa), AC-045 (Enquanto a IA trabalha, a forja espera), AC-046 (Falha da IA não gasta nada), AC-048 (Digitar na forja não mexe o boneco), AC-049 (Sem pontos, a arma fica em construção com barra de progresso), AC-050 (Quebrar parede enche a arma em construção), AC-051 (Ao completar, a arma fica pronta e vai para a mão), AC-063 (O placar se chama "Pontos de matéria")
  arquivos permitidos (e seus testes): app/tests/forja.spec.ts, app/tests/caverna.spec.ts, app/tests/controles.spec.ts, playwright.config.ts, .spec/features/be02-mapa-caverna/spec.md, .spec/features/be03-controles-armas-boneco/spec.md
  mensagem de commit: "T-022 be05-armas-ia: E2E da forja e textos de pontos de matéria"

Regras inegociáveis:
- Todo critério de aceite referenciado vira teste com @spec:AC-xxx no título.
- NUNCA enfraqueça, pule (skip/todo) ou apague um teste para passar — teste pulado não é prova e o audit acusa.
- Rode os testes localmente com `node scripts/verify-tests.mjs` até passarem.
- NÃO edite tasks.md, NÃO rode onp-spec verify/audit e NÃO toque em outras tarefas — o orquestrador cuida disso.
- Ao final de CADA tarefa: `git add` só no que você tocou e um commit próprio.' 'claude-sonnet-5-5' medium >> "$LOG_DIR/seq.log" 2>&1; then
    # commit de segurança se o agente esqueceu (rastreabilidade > perfeição)
    if [ -n "$(git status --porcelain)" ]; then
      git add -A && git commit -q -m 'T-022 be05-armas-ia: E2E da forja e textos de pontos de matéria (auto-commit do plano)'
    fi
    marcar_concluidas T-022
    verde "✔ T-022 concluída"
    return 0
  fi
  vermelho "✘ T-022 falhou (log: $LOG_DIR/seq.log)"
  amarelo "  reexecute só ela: bash .spec/features/be05-armas-ia/executar-tarefas.sh --seq T-022"
  FALHAS="$FALHAS T-022"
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
      amarelo "  para o veredito: bash .spec/features/be05-armas-ia/executar-tarefas.sh --gate"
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
  # onda 1: faixa-1 ∥ faixa-2 ∥ faixa-3
  info "onda 1: faixa-1 ∥ faixa-2 ∥ faixa-3 — janelas limpas em paralelo"
  executar_faixa_1 & PID_FAIXA_1=$!
  executar_faixa_2 & PID_FAIXA_2=$!
  executar_faixa_3 & PID_FAIXA_3=$!
  wait "$PID_FAIXA_1" || true
  wait "$PID_FAIXA_2" || true
  wait "$PID_FAIXA_3" || true
  # onda 2: faixa-4
  info "onda 2: faixa-4 — janelas limpas em paralelo"
  executar_faixa_4 & PID_FAIXA_4=$!
  wait "$PID_FAIXA_4" || true
  executar_seq_T_016 || true
  executar_seq_T_020 || true
  executar_seq_T_022 || true
  encerrar tudo
}

listar() {
  echo "execução: $RUN_ID (feature $FEATURE, branch $BASE_BRANCH)"
  echo "  faixa-1  onda 1  T-017"
  echo "  faixa-2  onda 1  T-018"
  echo "  faixa-3  onda 1  T-019"
  echo "  faixa-4  onda 2  T-021"
  echo "  seq       T-016 (sequencial)"
  echo "  seq       T-020 (sequencial)"
  echo "  seq       T-022 (sequencial)"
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
      faixa-3) evento --tipo inicio --escopo "faixa:faixa-3"; iniciar_resumos; executar_faixa_3 || true; encerrar "faixa:faixa-3" ;;
      faixa-4) evento --tipo inicio --escopo "faixa:faixa-4"; iniciar_resumos; executar_faixa_4 || true; encerrar "faixa:faixa-4" ;;
      *) falhar "faixa desconhecida: '$ALVO' — veja as disponíveis com --listar" ;;
    esac ;;
  seq)
    case "$ALVO" in
      T-016) evento --tipo inicio --escopo "seq:T-016"; iniciar_resumos; executar_seq_T_016 || true; encerrar "seq:T-016" ;;
      T-020) evento --tipo inicio --escopo "seq:T-020"; iniciar_resumos; executar_seq_T_020 || true; encerrar "seq:T-020" ;;
      T-022) evento --tipo inicio --escopo "seq:T-022"; iniciar_resumos; executar_seq_T_022 || true; encerrar "seq:T-022" ;;
      *) falhar "tarefa sequencial desconhecida: '$ALVO' — veja as disponíveis com --listar" ;;
    esac ;;
esac
