# Plano de execução — be19-mapa-zonas

> gerado por `onp-spec plano` em 2026-11-28 23:05 — NÃO edite à mão;
> mudou tasks.md ou a config? Regenere: `onp-spec plano be19-mapa-zonas`

## Resumo — o que vai acontecer

- **5 tarefa(s) pendente(s)**: 5 em 4 faixa(s) paralela(s) + 0 sequencial(is)
- **1 faixa = 1 worktree + 1 branch + 1 janela de contexto limpa** — faixas não compartilham nenhum arquivo entre si
- prefere outra seleção ou uma após a outra? Regenere com `onp-spec plano be19-mapa-zonas --paralelizar T-xxx,T-yyy` ou `--sequencial`
- tudo acontece na branch de trabalho `spec/be19-mapa-zonas`; levar para a main é decisão sua

## Faixas e ondas

### Onda 1 — faixa-1 ∥ faixa-2 ∥ faixa-3

#### faixa-1 — branch `spec/be19-mapa-zonas-faixa-1` — worktree `../onp-worktrees/your-magic-be19-mapa-zonas-faixa-1`

| tarefa | título | modelo | esforço | arquivos |
|---|---|---|---|---|
| T-081 | Contrato: blocos novos, mapa 160 × 60 e Picareta com dano 3 | `claude-sonnet-5-5` | medium | `app/types/cave.ts`, `app/game/blocks.ts`, `app/game/area.ts`, `app/game/melee.ts`, `app/game/cave.ts`, `app/game/projectile.ts`, `app/game/line-of-sight.ts`, `app/game/shop.ts`, `.spec/features/be02-mapa-caverna/spec.md`, `__tests__/game/map.test.ts`, `__tests__/game/be19-blocos.test.ts` |
| T-083 | Regras: minério, mineradora e mina | `claude-sonnet-5-5` | high | `app/game/miner.ts`, `app/game/landmine.ts`, `app/game/area.ts`, `app/game/charge.ts`, `app/game/cave.ts`, `__tests__/game/be19-regras.test.ts` |

#### faixa-2 — branch `spec/be19-mapa-zonas-faixa-2` — worktree `../onp-worktrees/your-magic-be19-mapa-zonas-faixa-2`

| tarefa | título | modelo | esforço | arquivos |
|---|---|---|---|---|
| T-082 | Gerador do mapa em zonas | `claude-sonnet-5-5` | high | `app/game/map.ts`, `__tests__/game/be19-gerador.test.ts` |

#### faixa-3 — branch `spec/be19-mapa-zonas-faixa-3` — worktree `../onp-worktrees/your-magic-be19-mapa-zonas-faixa-3`

| tarefa | título | modelo | esforço | arquivos |
|---|---|---|---|---|
| T-084 | View e barra de status com material industrial | `claude-sonnet-5-5` | medium | `app/game/vision.ts`, `app/components/cave/ammo-status.tsx`, `app/components/cave/cave-view.tsx`, `__tests__/game/be19-view.test.ts`, `__tests__/components/be19-industrial.test.tsx` |

### Onda 2 — faixa-4

#### faixa-4 — branch `spec/be19-mapa-zonas-faixa-4` — worktree `../onp-worktrees/your-magic-be19-mapa-zonas-faixa-4`

| tarefa | título | modelo | esforço | arquivos |
|---|---|---|---|---|
| T-085 | Arte: bloco escuro, minério e mineradora | `claude-sonnet-5-5` | medium | `app/lib/tile-art.ts`, `app/lib/tile-knowledge.ts`, `__tests__/lib/be19-tile-art.test.ts` |

## Gestão de branches e commits

1. branch de trabalho `spec/be19-mapa-zonas` criada do ponto atual (se ainda não existir)
2. cada faixa nasce dela como branch própria e roda no seu worktree — **1 tarefa = 1 commit** (`T-xxx feature: título`)
3. terminou a onda → merge `--no-ff` de cada faixa de volta, na ordem; conflito interrompe a faixa e pede resolução humana
4. faixa mesclada → worktree removido, branch apagada, tarefa marcada `[concluida]` no tasks.md
5. gate final na branch de trabalho: `onp-spec verify be19-mapa-zonas` + `onp-spec audit --ci` — **exit 0 ou não está pronto**

## Como executar

### ▶ Execução — Claude Code headless

```bash
bash .spec/features/be19-mapa-zonas/executar-tarefas.sh
```

Cada faixa roda `claude -p` com **janela de contexto limpa**, no seu worktree, com
`--model` e `--effort` já definidos por tarefa e permissões `acceptEdits`. Os prompts exatos estão
embutidos no script — quer rodar uma faixa na mão, é só copiá-los de lá.
Logs: `../onp-worktrees/your-magic-be19-mapa-zonas-logs/`.

### 📣 Acompanhamento — tabela + resumo no chat (a cada 1 min)

O script roda em **background**: o agente AVISA o usuário antes de iniciar e,
enquanto roda, posta no chat a cada ~1 minuto a **tabela de andamento** (qual
tarefa está rodando, qual não está, o que concluiu/falhou) junto com o
**resumo geral de andamento** (escrito por IA; sem IA, o motor resume). Ao
final, o usuário recebe o resumo completo da execução. A qualquer momento:

```bash
onp-spec resumo be19-mapa-zonas --tabela   # a tabela de andamento
onp-spec resumo be19-mapa-zonas            # o resumo em texto
```

