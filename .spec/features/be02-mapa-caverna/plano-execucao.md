# Plano de execução — be02-mapa-caverna

> gerado por `onp-spec plano` em 2026-11-28 05:34 — NÃO edite à mão;
> mudou tasks.md ou a config? Regenere: `onp-spec plano be02-mapa-caverna`

## Resumo — o que vai acontecer

- **5 tarefa(s) pendente(s)**: 5 em 5 faixa(s) paralela(s) + 0 sequencial(is)
- **1 faixa = 1 worktree + 1 branch + 1 janela de contexto limpa** — faixas não compartilham nenhum arquivo entre si
- prefere outra seleção ou uma após a outra? Regenere com `onp-spec plano be02-mapa-caverna --paralelizar T-xxx,T-yyy` ou `--sequencial`
- tudo acontece na branch de trabalho `spec/be02-mapa-caverna`; levar para a main é decisão sua

## Faixas e ondas

### Onda 1 — faixa-1 ∥ faixa-2 ∥ faixa-3

#### faixa-1 — branch `spec/be02-mapa-caverna-faixa-1` — worktree `../onp-worktrees/your-magic-be02-mapa-caverna-faixa-1`

| tarefa | título | modelo | esforço | arquivos |
|---|---|---|---|---|
| T-004 | Tipos da caverna e geração do mapa | `claude-sonnet-5-5` | high | `app/types/cave.ts`, `app/lib/random.ts`, `app/game/map.ts`, `__tests__/game/map.test.ts` |

#### faixa-2 — branch `spec/be02-mapa-caverna-faixa-2` — worktree `../onp-worktrees/your-magic-be02-mapa-caverna-faixa-2`

| tarefa | título | modelo | esforço | arquivos |
|---|---|---|---|---|
| T-005 | Regras da caverna: nascer, andar, socar, trocar de time | `claude-sonnet-5-5` | medium | `app/game/cave.ts`, `__tests__/game/cave.test.ts` |

#### faixa-3 — branch `spec/be02-mapa-caverna-faixa-3` — worktree `../onp-worktrees/your-magic-be02-mapa-caverna-faixa-3`

| tarefa | título | modelo | esforço | arquivos |
|---|---|---|---|---|
| T-006 | Visão em linha reta e seta para a bandeira | `claude-sonnet-5-5` | medium | `app/game/vision.ts`, `__tests__/game/vision.test.ts` |

### Onda 2 — faixa-4 ∥ faixa-5

#### faixa-4 — branch `spec/be02-mapa-caverna-faixa-4` — worktree `../onp-worktrees/your-magic-be02-mapa-caverna-faixa-4`

| tarefa | título | modelo | esforço | arquivos |
|---|---|---|---|---|
| T-007 | Servidor: sessão da caverna e mensagens de movimento/visão | `claude-sonnet-5-5` | high | `app/lib/room-messages.ts`, `app/services/cave-session.ts`, `app/services/room-socket.ts`, `server.ts`, `__tests__/services/cave-socket.test.ts` |

#### faixa-5 — branch `spec/be02-mapa-caverna-faixa-5` — worktree `../onp-worktrees/your-magic-be02-mapa-caverna-faixa-5`

| tarefa | título | modelo | esforço | arquivos |
|---|---|---|---|---|
| T-008 | Tela da caverna, painel e controles | `claude-sonnet-5-5` | medium | `app/hooks/use-room.ts`, `app/hooks/use-move-keys.ts`, `app/components/cave/cave-view.tsx`, `app/components/cave/cave-hud.tsx`, `app/page.tsx`, `playwright.config.ts`, `app/tests/caverna.spec.ts` |

## Gestão de branches e commits

1. branch de trabalho `spec/be02-mapa-caverna` criada do ponto atual (se ainda não existir)
2. cada faixa nasce dela como branch própria e roda no seu worktree — **1 tarefa = 1 commit** (`T-xxx feature: título`)
3. terminou a onda → merge `--no-ff` de cada faixa de volta, na ordem; conflito interrompe a faixa e pede resolução humana
4. faixa mesclada → worktree removido, branch apagada, tarefa marcada `[concluida]` no tasks.md
5. gate final na branch de trabalho: `onp-spec verify be02-mapa-caverna` + `onp-spec audit --ci` — **exit 0 ou não está pronto**

## Como executar

### ▶ Execução — Claude Code headless

```bash
bash .spec/features/be02-mapa-caverna/executar-tarefas.sh
```

Cada faixa roda `claude -p` com **janela de contexto limpa**, no seu worktree, com
`--model` e `--effort` já definidos por tarefa e permissões `acceptEdits`. Os prompts exatos estão
embutidos no script — quer rodar uma faixa na mão, é só copiá-los de lá.
Logs: `../onp-worktrees/your-magic-be02-mapa-caverna-logs/`.

### 📣 Acompanhamento — tabela + resumo no chat (a cada 1 min)

O script roda em **background**: o agente AVISA o usuário antes de iniciar e,
enquanto roda, posta no chat a cada ~1 minuto a **tabela de andamento** (qual
tarefa está rodando, qual não está, o que concluiu/falhou) junto com o
**resumo geral de andamento** (escrito por IA; sem IA, o motor resume). Ao
final, o usuário recebe o resumo completo da execução. A qualquer momento:

```bash
onp-spec resumo be02-mapa-caverna --tabela   # a tabela de andamento
onp-spec resumo be02-mapa-caverna            # o resumo em texto
```

