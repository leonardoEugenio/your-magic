# Plano de execução — be61-construcoes-da-base

> gerado por `onp-spec plano` em 2026-12-12 22:31 — NÃO edite à mão;
> mudou tasks.md ou a config? Regenere: `onp-spec plano be61-construcoes-da-base`

## Resumo — o que vai acontecer

- **5 tarefa(s) pendente(s)**: 5 em 4 faixa(s) paralela(s) + 0 sequencial(is)
- **1 faixa = 1 worktree + 1 branch + 1 janela de contexto limpa** — faixas não compartilham nenhum arquivo entre si
- prefere outra seleção ou uma após a outra? Regenere com `onp-spec plano be61-construcoes-da-base --paralelizar T-xxx,T-yyy` ou `--sequencial`
- tudo acontece na branch de trabalho `spec/be61-construcoes-da-base`; levar para a main é decisão sua

## Faixas e ondas

### Onda 1 — faixa-1 ∥ faixa-2 ∥ faixa-3

#### faixa-1 — branch `spec/be61-construcoes-da-base-faixa-1` — worktree `../onp-worktrees/your-magic-be61-construcoes-da-base-faixa-1`

| tarefa | título | modelo | esforço | arquivos |
|---|---|---|---|---|
| T-212 | Espantalho só fora da produção | `claude-sonnet-5-5` | medium | `app/game/dummy.ts`, `__tests__/game/be61-espantalho-producao.test.ts` |

#### faixa-2 — branch `spec/be61-construcoes-da-base-faixa-2` — worktree `../onp-worktrees/your-magic-be61-construcoes-da-base-faixa-2`

| tarefa | título | modelo | esforço | arquivos |
|---|---|---|---|---|
| T-213 | Arte: armazém quebrado, estação quebrada e círculo de cura | `claude-sonnet-5-5` | medium | `.claude/skills/pixel-art/arte/construcoes/base-do-time.mjs`, `public/sprites/construcoes`, `.claude/skills/pixel-art/arte/efeitos/estacao-cura.mjs`, `public/sprites/efeitos/estacao-cura.png`, `public/sprites/efeitos/estacao-cura.json`, `__tests__/lib/be61-arte.test.ts` |

#### faixa-3 — branch `spec/be61-construcoes-da-base-faixa-3` — worktree `../onp-worktrees/your-magic-be61-construcoes-da-base-faixa-3`

| tarefa | título | modelo | esforço | arquivos |
|---|---|---|---|---|
| T-214 | Motor: armazém quebrado e conserto com F, fora da loja | `claude-sonnet-5-5` | medium | `app/game/base-buildings.ts`, `app/game/structures.ts`, `app/game/warehouse.ts`, `app/game/house.ts`, `app/game/vision.ts`, `app/game/shop.ts`, `app/game/shop-catalog.ts`, `app/types`, `app/services`, `app/lib/room-messages.ts`, `__tests__/game/be61-armazem.test.ts` |
| T-215 | Motor: estação de cura | `claude-sonnet-5-5` | medium | `app/game/base-buildings.ts`, `app/game/healing-station.ts`, `app/game/health.ts`, `app/game/step-cave.ts`, `__tests__/game/be61-estacao-cura.test.ts` |

### Onda 2 — faixa-4

#### faixa-4 — branch `spec/be61-construcoes-da-base-faixa-4` — worktree `../onp-worktrees/your-magic-be61-construcoes-da-base-faixa-4`

| tarefa | título | modelo | esforço | arquivos |
|---|---|---|---|---|
| T-216 | Tela: balões, F, círculo, +N, textos, manual e tutorial | `claude-sonnet-5-5` | medium | `app/components`, `app/lib`, `app/hooks`, `app/page.tsx`, `__tests__/components/be61-tela.test.tsx` |

## Gestão de branches e commits

1. branch de trabalho `spec/be61-construcoes-da-base` criada do ponto atual (se ainda não existir)
2. cada faixa nasce dela como branch própria e roda no seu worktree — **1 tarefa = 1 commit** (`T-xxx feature: título`)
3. terminou a onda → merge `--no-ff` de cada faixa de volta, na ordem; conflito interrompe a faixa e pede resolução humana
4. faixa mesclada → worktree removido, branch apagada, tarefa marcada `[concluida]` no tasks.md
5. gate final na branch de trabalho: `onp-spec verify be61-construcoes-da-base` + `onp-spec audit --ci` — **exit 0 ou não está pronto**

## Como executar

### ▶ Execução — Claude Code headless

```bash
bash .spec/features/be61-construcoes-da-base/executar-tarefas.sh
```

Cada faixa roda `claude -p` com **janela de contexto limpa**, no seu worktree, com
`--model` e `--effort` já definidos por tarefa e permissões `acceptEdits`. Os prompts exatos estão
embutidos no script — quer rodar uma faixa na mão, é só copiá-los de lá.
Logs: `../onp-worktrees/your-magic-be61-construcoes-da-base-logs/`.

### 📣 Acompanhamento — tabela + resumo no chat (a cada 1 min)

O script roda em **background**: o agente AVISA o usuário antes de iniciar e,
enquanto roda, posta no chat a cada ~1 minuto a **tabela de andamento** (qual
tarefa está rodando, qual não está, o que concluiu/falhou) junto com o
**resumo geral de andamento** (escrito por IA; sem IA, o motor resume). Ao
final, o usuário recebe o resumo completo da execução. A qualquer momento:

```bash
onp-spec resumo be61-construcoes-da-base --tabela   # a tabela de andamento
onp-spec resumo be61-construcoes-da-base            # o resumo em texto
```

