# Plano de execução — be05-armas-ia

> gerado por `onp-spec plano` em 2026-11-28 06:24 — NÃO edite à mão;
> mudou tasks.md ou a config? Regenere: `onp-spec plano be05-armas-ia`

## Resumo — o que vai acontecer

- **7 tarefa(s) pendente(s)**: 7 em 7 faixa(s) paralela(s) + 0 sequencial(is)
- **1 faixa = 1 worktree + 1 branch + 1 janela de contexto limpa** — faixas não compartilham nenhum arquivo entre si
- prefere outra seleção ou uma após a outra? Regenere com `onp-spec plano be05-armas-ia --paralelizar T-xxx,T-yyy` ou `--sequencial`
- tudo acontece na branch de trabalho `spec/be05-armas-ia`; levar para a main é decisão sua

## Faixas e ondas

### Onda 1 — faixa-1 ∥ faixa-2 ∥ faixa-3

#### faixa-1 — branch `spec/be05-armas-ia-faixa-1` — worktree `../onp-worktrees/your-magic-be05-armas-ia-faixa-1`

| tarefa | título | modelo | esforço | arquivos |
|---|---|---|---|---|
| T-016 | Contrato: campos da arma, tipos e mensagens | `claude-sonnet-5-5` | high | `app/lib/weapon-schema.ts`, `app/types/weapon.ts`, `app/types/cave.ts`, `app/lib/room-messages.ts` |

#### faixa-2 — branch `spec/be05-armas-ia-faixa-2` — worktree `../onp-worktrees/your-magic-be05-armas-ia-faixa-2`

| tarefa | título | modelo | esforço | arquivos |
|---|---|---|---|---|
| T-017 | Regras da arma: ajustar aos limites e piso de preço | `claude-sonnet-5-5` | medium | `app/game/weapon.ts`, `__tests__/game/weapon.test.ts` |

#### faixa-3 — branch `spec/be05-armas-ia-faixa-3` — worktree `../onp-worktrees/your-magic-be05-armas-ia-faixa-3`

| tarefa | título | modelo | esforço | arquivos |
|---|---|---|---|---|
| T-018 | Regras da caverna: arma na barra, construção, alcance e intervalo | `claude-sonnet-5-5` | high | `app/game/cave.ts`, `app/game/vision.ts`, `__tests__/game/cave-forge.test.ts`, `__tests__/game/cave.test.ts`, `__tests__/game/vision.test.ts` |

### Onda 2 — faixa-4 ∥ faixa-5 ∥ faixa-6

#### faixa-4 — branch `spec/be05-armas-ia-faixa-4` — worktree `../onp-worktrees/your-magic-be05-armas-ia-faixa-4`

| tarefa | título | modelo | esforço | arquivos |
|---|---|---|---|---|
| T-019 | Gerador de armas: Gemini e gerador falso | `claude-sonnet-5-5` | medium | `app/services/weapon-generator.ts`, `__tests__/services/weapon-generator.test.ts`, `.env.example`, `.env.test` |

#### faixa-5 — branch `spec/be05-armas-ia-faixa-5` — worktree `../onp-worktrees/your-magic-be05-armas-ia-faixa-5`

| tarefa | título | modelo | esforço | arquivos |
|---|---|---|---|---|
| T-020 | Servidor: pedido de arma pelo WebSocket | `claude-sonnet-5-5` | medium | `app/services/cave-session.ts`, `app/services/room-socket.ts`, `__tests__/services/forge-socket.test.ts` |

#### faixa-6 — branch `spec/be05-armas-ia-faixa-6` — worktree `../onp-worktrees/your-magic-be05-armas-ia-faixa-6`

| tarefa | título | modelo | esforço | arquivos |
|---|---|---|---|---|
| T-021 | Tela: forja, barra com progresso e detalhes, mão e brilho roxo | `claude-sonnet-5-5` | high | `app/components/cave/weapon-forge.tsx`, `app/components/cave/weapon-bar.tsx`, `app/components/cave/player-sprite.tsx`, `app/components/cave/cave-hud.tsx`, `app/components/cave/cave-view.tsx`, `app/hooks/use-room.ts`, `app/hooks/use-move-keys.ts`, `app/globals.css`, `__tests__/components/weapon-bar.test.tsx`, `__tests__/components/player-sprite.test.tsx` |

### Onda 3 — faixa-7

#### faixa-7 — branch `spec/be05-armas-ia-faixa-7` — worktree `../onp-worktrees/your-magic-be05-armas-ia-faixa-7`

| tarefa | título | modelo | esforço | arquivos |
|---|---|---|---|---|
| T-022 | E2E da forja e textos de pontos de matéria | `claude-sonnet-5-5` | medium | `app/tests/forja.spec.ts`, `app/tests/caverna.spec.ts`, `app/tests/controles.spec.ts`, `playwright.config.ts`, `.spec/features/be02-mapa-caverna/spec.md`, `.spec/features/be03-controles-armas-boneco/spec.md` |

## Gestão de branches e commits

1. branch de trabalho `spec/be05-armas-ia` criada do ponto atual (se ainda não existir)
2. cada faixa nasce dela como branch própria e roda no seu worktree — **1 tarefa = 1 commit** (`T-xxx feature: título`)
3. terminou a onda → merge `--no-ff` de cada faixa de volta, na ordem; conflito interrompe a faixa e pede resolução humana
4. faixa mesclada → worktree removido, branch apagada, tarefa marcada `[concluida]` no tasks.md
5. gate final na branch de trabalho: `onp-spec verify be05-armas-ia` + `onp-spec audit --ci` — **exit 0 ou não está pronto**

## Como executar

### ▶ Execução — Claude Code headless

```bash
bash .spec/features/be05-armas-ia/executar-tarefas.sh
```

Cada faixa roda `claude -p` com **janela de contexto limpa**, no seu worktree, com
`--model` e `--effort` já definidos por tarefa e permissões `acceptEdits`. Os prompts exatos estão
embutidos no script — quer rodar uma faixa na mão, é só copiá-los de lá.
Logs: `../onp-worktrees/your-magic-be05-armas-ia-logs/`.

### 📣 Acompanhamento — tabela + resumo no chat (a cada 1 min)

O script roda em **background**: o agente AVISA o usuário antes de iniciar e,
enquanto roda, posta no chat a cada ~1 minuto a **tabela de andamento** (qual
tarefa está rodando, qual não está, o que concluiu/falhou) junto com o
**resumo geral de andamento** (escrito por IA; sem IA, o motor resume). Ao
final, o usuário recebe o resumo completo da execução. A qualquer momento:

```bash
onp-spec resumo be05-armas-ia --tabela   # a tabela de andamento
onp-spec resumo be05-armas-ia            # o resumo em texto
```

