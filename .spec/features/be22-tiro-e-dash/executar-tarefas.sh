#!/usr/bin/env bash
# executar-tarefas.sh — gerado por `onp-spec plano be22-tiro-e-dash` em 2026-11-29 15:03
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
# resumo do que está rolando, a qualquer momento: onp-spec resumo be22-tiro-e-dash
set -u
set -o pipefail

RUN_ID='your-magic-be22-tiro-e-dash-mx1yxyo9'
FEATURE='be22-tiro-e-dash'
BASE_BRANCH='spec/be22-tiro-e-dash'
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
  git ls-files --error-unmatch -- '.spec/features/be22-tiro-e-dash/spec.md' >/dev/null 2>&1 || falhar "spec.md não está commitada — os worktrees das faixas precisam dela no git"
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
  LOG_DIR="$(dirname "$TOPLEVEL")/onp-worktrees/your-magic-be22-tiro-e-dash-logs"
  WT_BASE="$(dirname "$TOPLEVEL")/onp-worktrees/your-magic-be22-tiro-e-dash"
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
    amarelo "  reexecute só ela: bash .spec/features/be22-tiro-e-dash/executar-tarefas.sh --faixa $1"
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
    amarelo "  veja o log: $LOG_DIR/$1.log — reexecute só ela: bash .spec/features/be22-tiro-e-dash/executar-tarefas.sh --faixa $1"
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

# ── sequencial T-094 (ordem do tasks.md) ──
executar_seq_T_094() {
  info 'sequencial T-094 — Motor: projétil com velocidade e largura'
  if rodar_tarefa seq 'T-094' 'Você executa UMA tarefa da feature "be22-tiro-e-dash" (fluxo onp-spec, spec-anchored).
Leia primeiro: .spec/features/be22-tiro-e-dash/spec.md, .spec/features/be22-tiro-e-dash/tasks.md e .spec/constituicao.md.

Sua tarefa (somente ela):
T-094 — "Motor: projétil com velocidade e largura"
  critérios/refs: AC-243 (O tiro anda na velocidade da arma, sem pular), AC-244 (A largura do tiro decide quem ele pega), AC-245 (O tiro some no fim do alcance), AC-246 (Velocidade e largura são campos editáveis da arma)
  arquivos permitidos (e seus testes): app/game/projectile.ts, app/types/weapon.ts, app/types/cave.ts, app/game/shop.ts, app/lib/weapon-schema.ts, app/game/vision.ts, __tests__/game/be22-tiro.test.ts, __tests__/game/cave-projectile.test.ts, __tests__/game/be17-pistola-arco.test.ts, __tests__/game/shop.test.ts, __tests__/services/projectile-socket.test.ts
  mensagem de commit: "T-094 be22-tiro-e-dash: Motor: projétil com velocidade e largura"

Regras inegociáveis:
- Todo critério de aceite referenciado vira teste com @spec:AC-xxx no título.
- NUNCA enfraqueça, pule (skip/todo) ou apague um teste para passar — teste pulado não é prova e o audit acusa.
- Rode os testes localmente com `node scripts/verify-tests.mjs` até passarem.
- NÃO edite tasks.md, NÃO rode onp-spec verify/audit e NÃO toque em outras tarefas — o orquestrador cuida disso.
- Ao final de CADA tarefa: `git add` só no que você tocou e um commit próprio.' 'claude-sonnet-5-5' medium >> "$LOG_DIR/seq.log" 2>&1; then
    # commit de segurança se o agente esqueceu (rastreabilidade > perfeição)
    if [ -n "$(git status --porcelain)" ]; then
      git add -A && git commit -q -m 'T-094 be22-tiro-e-dash: Motor: projétil com velocidade e largura (auto-commit do plano)'
    fi
    marcar_concluidas T-094
    verde "✔ T-094 concluída"
    return 0
  fi
  vermelho "✘ T-094 falhou (log: $LOG_DIR/seq.log)"
  amarelo "  reexecute só ela: bash .spec/features/be22-tiro-e-dash/executar-tarefas.sh --seq T-094"
  FALHAS="$FALHAS T-094"
  return 1
}

# ── sequencial T-095 (ordem do tasks.md) ──
executar_seq_T_095() {
  info 'sequencial T-095 — Arte: flecha e bala em pixel art'
  if rodar_tarefa seq 'T-095' 'Você executa UMA tarefa da feature "be22-tiro-e-dash" (fluxo onp-spec, spec-anchored).
Leia primeiro: .spec/features/be22-tiro-e-dash/spec.md, .spec/features/be22-tiro-e-dash/tasks.md e .spec/constituicao.md.

Sua tarefa (somente ela):
T-095 — "Arte: flecha e bala em pixel art"
  critérios/refs: AC-247 (Cada tiro tem o seu desenho em pixel art, animado)
  arquivos permitidos (e seus testes): .claude/skills/pixel-art/arte/efeitos/projeteis.mjs, public/sprites/efeitos/projeteis.png, public/sprites/efeitos/projeteis.json, app/components/cave/projectile-sprite.tsx, app/globals.css, __tests__/components/be22-projetil-pixel.test.tsx
  mensagem de commit: "T-095 be22-tiro-e-dash: Arte: flecha e bala em pixel art"

Regras inegociáveis:
- Todo critério de aceite referenciado vira teste com @spec:AC-xxx no título.
- NUNCA enfraqueça, pule (skip/todo) ou apague um teste para passar — teste pulado não é prova e o audit acusa.
- Rode os testes localmente com `node scripts/verify-tests.mjs` até passarem.
- NÃO edite tasks.md, NÃO rode onp-spec verify/audit e NÃO toque em outras tarefas — o orquestrador cuida disso.
- Ao final de CADA tarefa: `git add` só no que você tocou e um commit próprio.' 'claude-sonnet-5-5' medium >> "$LOG_DIR/seq.log" 2>&1; then
    # commit de segurança se o agente esqueceu (rastreabilidade > perfeição)
    if [ -n "$(git status --porcelain)" ]; then
      git add -A && git commit -q -m 'T-095 be22-tiro-e-dash: Arte: flecha e bala em pixel art (auto-commit do plano)'
    fi
    marcar_concluidas T-095
    verde "✔ T-095 concluída"
    return 0
  fi
  vermelho "✘ T-095 falhou (log: $LOG_DIR/seq.log)"
  amarelo "  reexecute só ela: bash .spec/features/be22-tiro-e-dash/executar-tarefas.sh --seq T-095"
  FALHAS="$FALHAS T-095"
  return 1
}

# ── sequencial T-096 (ordem do tasks.md) ──
executar_seq_T_096() {
  info 'sequencial T-096 — Motor: dash com duração que fere o caminho todo'
  if rodar_tarefa seq 'T-096' 'Você executa UMA tarefa da feature "be22-tiro-e-dash" (fluxo onp-spec, spec-anchored).
Leia primeiro: .spec/features/be22-tiro-e-dash/spec.md, .spec/features/be22-tiro-e-dash/tasks.md e .spec/constituicao.md.

Sua tarefa (somente ela):
T-096 — "Motor: dash com duração que fere o caminho todo"
  critérios/refs: AC-248 (O dash dura um tempo e o boneco desliza), AC-249 (Inimigo em qualquer ponto do caminho leva o dano), AC-250 (Cada inimigo leva o dano uma vez por dash), AC-251 (O inimigo atingido é empurrado), AC-252 (O dash atravessa até um número de inimigos), AC-253 (O dash espera o cooldown), AC-254 (Os parâmetros da Espada)
  arquivos permitidos (e seus testes): app/game/melee.ts, app/game/dash.ts, app/game/slide.ts, app/game/cave.ts, app/types/cave.ts, app/types/weapon.ts, app/game/shop.ts, app/services/cave-session.ts, __tests__/game/be22-dash.test.ts, __tests__/game/be17-espada-picareta.test.ts
  mensagem de commit: "T-096 be22-tiro-e-dash: Motor: dash com duração que fere o caminho todo"

Regras inegociáveis:
- Todo critério de aceite referenciado vira teste com @spec:AC-xxx no título.
- NUNCA enfraqueça, pule (skip/todo) ou apague um teste para passar — teste pulado não é prova e o audit acusa.
- Rode os testes localmente com `node scripts/verify-tests.mjs` até passarem.
- NÃO edite tasks.md, NÃO rode onp-spec verify/audit e NÃO toque em outras tarefas — o orquestrador cuida disso.
- Ao final de CADA tarefa: `git add` só no que você tocou e um commit próprio.' 'claude-sonnet-5-5' high >> "$LOG_DIR/seq.log" 2>&1; then
    # commit de segurança se o agente esqueceu (rastreabilidade > perfeição)
    if [ -n "$(git status --porcelain)" ]; then
      git add -A && git commit -q -m 'T-096 be22-tiro-e-dash: Motor: dash com duração que fere o caminho todo (auto-commit do plano)'
    fi
    marcar_concluidas T-096
    verde "✔ T-096 concluída"
    return 0
  fi
  vermelho "✘ T-096 falhou (log: $LOG_DIR/seq.log)"
  amarelo "  reexecute só ela: bash .spec/features/be22-tiro-e-dash/executar-tarefas.sh --seq T-096"
  FALHAS="$FALHAS T-096"
  return 1
}

# ── sequencial T-097 (ordem do tasks.md) ──
executar_seq_T_097() {
  info 'sequencial T-097 — Arte: dash como raio reto com partículas'
  if rodar_tarefa seq 'T-097' 'Você executa UMA tarefa da feature "be22-tiro-e-dash" (fluxo onp-spec, spec-anchored).
Leia primeiro: .spec/features/be22-tiro-e-dash/spec.md, .spec/features/be22-tiro-e-dash/tasks.md e .spec/constituicao.md.

Sua tarefa (somente ela):
T-097 — "Arte: dash como raio reto com partículas"
  critérios/refs: AC-255 (Raio reto com partículas pelo caminho do dash)
  arquivos permitidos (e seus testes): .claude/skills/pixel-art/arte/efeitos/raio-dash.mjs, public/sprites/efeitos/raio-dash.png, public/sprites/efeitos/raio-dash.json, app/components/cave/dash-effect.tsx, app/components/cave/player-sprite.tsx, app/globals.css, __tests__/components/be22-raio-dash.test.tsx
  mensagem de commit: "T-097 be22-tiro-e-dash: Arte: dash como raio reto com partículas"

Regras inegociáveis:
- Todo critério de aceite referenciado vira teste com @spec:AC-xxx no título.
- NUNCA enfraqueça, pule (skip/todo) ou apague um teste para passar — teste pulado não é prova e o audit acusa.
- Rode os testes localmente com `node scripts/verify-tests.mjs` até passarem.
- NÃO edite tasks.md, NÃO rode onp-spec verify/audit e NÃO toque em outras tarefas — o orquestrador cuida disso.
- Ao final de CADA tarefa: `git add` só no que você tocou e um commit próprio.' 'claude-sonnet-5-5' medium >> "$LOG_DIR/seq.log" 2>&1; then
    # commit de segurança se o agente esqueceu (rastreabilidade > perfeição)
    if [ -n "$(git status --porcelain)" ]; then
      git add -A && git commit -q -m 'T-097 be22-tiro-e-dash: Arte: dash como raio reto com partículas (auto-commit do plano)'
    fi
    marcar_concluidas T-097
    verde "✔ T-097 concluída"
    return 0
  fi
  vermelho "✘ T-097 falhou (log: $LOG_DIR/seq.log)"
  amarelo "  reexecute só ela: bash .spec/features/be22-tiro-e-dash/executar-tarefas.sh --seq T-097"
  FALHAS="$FALHAS T-097"
  return 1
}

# ── sequencial T-098 (ordem do tasks.md) ──
executar_seq_T_098() {
  info 'sequencial T-098 — O próprio tiro por cima da sombra'
  if rodar_tarefa seq 'T-098' 'Você executa UMA tarefa da feature "be22-tiro-e-dash" (fluxo onp-spec, spec-anchored).
Leia primeiro: .spec/features/be22-tiro-e-dash/spec.md, .spec/features/be22-tiro-e-dash/tasks.md e .spec/constituicao.md.

Sua tarefa (somente ela):
T-098 — "O próprio tiro por cima da sombra"
  critérios/refs: AC-256 (O tiro de quem disparou fica por cima da sombra)
  arquivos permitidos (e seus testes): app/components/cave/camera-layer.tsx, app/components/cave/cave-view.tsx, app/tests/be22-tiro-na-sombra.spec.ts
  mensagem de commit: "T-098 be22-tiro-e-dash: O próprio tiro por cima da sombra"

Regras inegociáveis:
- Todo critério de aceite referenciado vira teste com @spec:AC-xxx no título.
- NUNCA enfraqueça, pule (skip/todo) ou apague um teste para passar — teste pulado não é prova e o audit acusa.
- Rode os testes localmente com `node scripts/verify-tests.mjs` até passarem.
- NÃO edite tasks.md, NÃO rode onp-spec verify/audit e NÃO toque em outras tarefas — o orquestrador cuida disso.
- Ao final de CADA tarefa: `git add` só no que você tocou e um commit próprio.' 'claude-sonnet-5-5' medium >> "$LOG_DIR/seq.log" 2>&1; then
    # commit de segurança se o agente esqueceu (rastreabilidade > perfeição)
    if [ -n "$(git status --porcelain)" ]; then
      git add -A && git commit -q -m 'T-098 be22-tiro-e-dash: O próprio tiro por cima da sombra (auto-commit do plano)'
    fi
    marcar_concluidas T-098
    verde "✔ T-098 concluída"
    return 0
  fi
  vermelho "✘ T-098 falhou (log: $LOG_DIR/seq.log)"
  amarelo "  reexecute só ela: bash .spec/features/be22-tiro-e-dash/executar-tarefas.sh --seq T-098"
  FALHAS="$FALHAS T-098"
  return 1
}

# ── sequencial T-099 (ordem do tasks.md) ──
executar_seq_T_099() {
  info 'sequencial T-099 — Som de acerto do tiro'
  if rodar_tarefa seq 'T-099' 'Você executa UMA tarefa da feature "be22-tiro-e-dash" (fluxo onp-spec, spec-anchored).
Leia primeiro: .spec/features/be22-tiro-e-dash/spec.md, .spec/features/be22-tiro-e-dash/tasks.md e .spec/constituicao.md.

Sua tarefa (somente ela):
T-099 — "Som de acerto do tiro"
  critérios/refs: AC-257 (O servidor conta os acertos de quem atirou), AC-258 (A tela toca o som de acerto)
  arquivos permitidos (e seus testes): app/game/projectile.ts, app/types/cave.ts, app/game/vision.ts, app/lib/alarm-sound.ts, app/hooks/use-hit-sound.ts, app/components/cave/cave-view.tsx, __tests__/game/be22-acerto.test.ts, __tests__/hooks/be22-som-acerto.test.tsx
  mensagem de commit: "T-099 be22-tiro-e-dash: Som de acerto do tiro"

Regras inegociáveis:
- Todo critério de aceite referenciado vira teste com @spec:AC-xxx no título.
- NUNCA enfraqueça, pule (skip/todo) ou apague um teste para passar — teste pulado não é prova e o audit acusa.
- Rode os testes localmente com `node scripts/verify-tests.mjs` até passarem.
- NÃO edite tasks.md, NÃO rode onp-spec verify/audit e NÃO toque em outras tarefas — o orquestrador cuida disso.
- Ao final de CADA tarefa: `git add` só no que você tocou e um commit próprio.' 'claude-sonnet-5-5' low >> "$LOG_DIR/seq.log" 2>&1; then
    # commit de segurança se o agente esqueceu (rastreabilidade > perfeição)
    if [ -n "$(git status --porcelain)" ]; then
      git add -A && git commit -q -m 'T-099 be22-tiro-e-dash: Som de acerto do tiro (auto-commit do plano)'
    fi
    marcar_concluidas T-099
    verde "✔ T-099 concluída"
    return 0
  fi
  vermelho "✘ T-099 falhou (log: $LOG_DIR/seq.log)"
  amarelo "  reexecute só ela: bash .spec/features/be22-tiro-e-dash/executar-tarefas.sh --seq T-099"
  FALHAS="$FALHAS T-099"
  return 1
}

# ── sequencial T-100 (ordem do tasks.md) ──
executar_seq_T_100() {
  info 'sequencial T-100 — Tela tremendo e cantos vermelhos ao levar dano'
  if rodar_tarefa seq 'T-100' 'Você executa UMA tarefa da feature "be22-tiro-e-dash" (fluxo onp-spec, spec-anchored).
Leia primeiro: .spec/features/be22-tiro-e-dash/spec.md, .spec/features/be22-tiro-e-dash/tasks.md e .spec/constituicao.md.

Sua tarefa (somente ela):
T-100 — "Tela tremendo e cantos vermelhos ao levar dano"
  critérios/refs: AC-259 (Tela tremendo e cantos vermelhos ao levar dano)
  arquivos permitidos (e seus testes): app/hooks/use-hurt-flash.ts, app/components/cave/cave-view.tsx, app/globals.css, __tests__/components/be22-dano-na-tela.test.tsx
  mensagem de commit: "T-100 be22-tiro-e-dash: Tela tremendo e cantos vermelhos ao levar dano"

Regras inegociáveis:
- Todo critério de aceite referenciado vira teste com @spec:AC-xxx no título.
- NUNCA enfraqueça, pule (skip/todo) ou apague um teste para passar — teste pulado não é prova e o audit acusa.
- Rode os testes localmente com `node scripts/verify-tests.mjs` até passarem.
- NÃO edite tasks.md, NÃO rode onp-spec verify/audit e NÃO toque em outras tarefas — o orquestrador cuida disso.
- Ao final de CADA tarefa: `git add` só no que você tocou e um commit próprio.' 'claude-sonnet-5-5' low >> "$LOG_DIR/seq.log" 2>&1; then
    # commit de segurança se o agente esqueceu (rastreabilidade > perfeição)
    if [ -n "$(git status --porcelain)" ]; then
      git add -A && git commit -q -m 'T-100 be22-tiro-e-dash: Tela tremendo e cantos vermelhos ao levar dano (auto-commit do plano)'
    fi
    marcar_concluidas T-100
    verde "✔ T-100 concluída"
    return 0
  fi
  vermelho "✘ T-100 falhou (log: $LOG_DIR/seq.log)"
  amarelo "  reexecute só ela: bash .spec/features/be22-tiro-e-dash/executar-tarefas.sh --seq T-100"
  FALHAS="$FALHAS T-100"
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
      amarelo "  para o veredito: bash .spec/features/be22-tiro-e-dash/executar-tarefas.sh --gate"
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
  executar_seq_T_094 || true
  executar_seq_T_095 || true
  executar_seq_T_096 || true
  executar_seq_T_097 || true
  executar_seq_T_098 || true
  executar_seq_T_099 || true
  executar_seq_T_100 || true
  encerrar tudo
}

listar() {
  echo "execução: $RUN_ID (feature $FEATURE, branch $BASE_BRANCH)"
  echo "  seq       T-094 (sequencial)"
  echo "  seq       T-095 (sequencial)"
  echo "  seq       T-096 (sequencial)"
  echo "  seq       T-097 (sequencial)"
  echo "  seq       T-098 (sequencial)"
  echo "  seq       T-099 (sequencial)"
  echo "  seq       T-100 (sequencial)"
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
      *) falhar "faixa desconhecida: '$ALVO' — veja as disponíveis com --listar" ;;
    esac ;;
  seq)
    case "$ALVO" in
      T-094) evento --tipo inicio --escopo "seq:T-094"; iniciar_resumos; executar_seq_T_094 || true; encerrar "seq:T-094" ;;
      T-095) evento --tipo inicio --escopo "seq:T-095"; iniciar_resumos; executar_seq_T_095 || true; encerrar "seq:T-095" ;;
      T-096) evento --tipo inicio --escopo "seq:T-096"; iniciar_resumos; executar_seq_T_096 || true; encerrar "seq:T-096" ;;
      T-097) evento --tipo inicio --escopo "seq:T-097"; iniciar_resumos; executar_seq_T_097 || true; encerrar "seq:T-097" ;;
      T-098) evento --tipo inicio --escopo "seq:T-098"; iniciar_resumos; executar_seq_T_098 || true; encerrar "seq:T-098" ;;
      T-099) evento --tipo inicio --escopo "seq:T-099"; iniciar_resumos; executar_seq_T_099 || true; encerrar "seq:T-099" ;;
      T-100) evento --tipo inicio --escopo "seq:T-100"; iniciar_resumos; executar_seq_T_100 || true; encerrar "seq:T-100" ;;
      *) falhar "tarefa sequencial desconhecida: '$ALVO' — veja as disponíveis com --listar" ;;
    esac ;;
esac
