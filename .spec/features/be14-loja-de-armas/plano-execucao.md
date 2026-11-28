# Plano de execução — be14-loja-de-armas

> gerado por `onp-spec plano` em 2026-11-28 18:11 — NÃO edite à mão;
> mudou tasks.md ou a config? Regenere: `onp-spec plano be14-loja-de-armas --paralelizar T-052,T-053,T-056`

## Resumo — o que vai acontecer

- **5 tarefa(s) pendente(s)**: 3 em 3 faixa(s) paralela(s) + 2 sequencial(is)
- **seleção do usuário**: paralelizar só T-052, T-053, T-056 — as demais rodam uma após a outra, ao final
- **1 faixa = 1 worktree + 1 branch + 1 janela de contexto limpa** — faixas não compartilham nenhum arquivo entre si
- prefere outra seleção ou uma após a outra? Regenere com `onp-spec plano be14-loja-de-armas --paralelizar T-xxx,T-yyy` ou `--sequencial`
- tudo acontece na branch de trabalho `spec/be14-loja-de-armas`; levar para a main é decisão sua

## Faixas e ondas

### Onda 1 — faixa-1 ∥ faixa-2 ∥ faixa-3

#### faixa-1 — branch `spec/be14-loja-de-armas-faixa-1` — worktree `../onp-worktrees/your-magic-be14-loja-de-armas-faixa-1`

| tarefa | título | modelo | esforço | arquivos |
|---|---|---|---|---|
| T-052 | Catálogo da loja e compra no motor do jogo | `claude-sonnet-5-5` | medium | `app/types/shop.ts`, `app/game/shop.ts`, `app/types/weapon.ts`, `__tests__/game/shop.test.ts` |

#### faixa-2 — branch `spec/be14-loja-de-armas-faixa-2` — worktree `../onp-worktrees/your-magic-be14-loja-de-armas-faixa-2`

| tarefa | título | modelo | esforço | arquivos |
|---|---|---|---|---|
| T-053 | C4 plantado e detonado no motor do jogo | `claude-sonnet-5-5` | medium | `app/game/charge.ts`, `app/game/cave.ts`, `app/types/cave.ts`, `app/game/vision.ts`, `__tests__/game/c4.test.ts` |

#### faixa-3 — branch `spec/be14-loja-de-armas-faixa-3` — worktree `../onp-worktrees/your-magic-be14-loja-de-armas-faixa-3`

| tarefa | título | modelo | esforço | arquivos |
|---|---|---|---|---|
| T-056 | Bandeira e C4 desenhados na caverna | `claude-sonnet-5-5` | low | `app/components/cave/cave-tile.tsx`, `app/components/cave/cave-view.tsx`, `app/components/cave/c4-sprite.tsx`, `__tests__/components/cave-tile.test.tsx`, `__tests__/components/cave-flag-c4.test.tsx` |

## Tarefas sequenciais (após as ondas, na árvore principal)

| tarefa | título | modelo | esforço | por que sequencial |
|---|---|---|---|---|
| T-054 | Mensagens de compra e detonação no servidor | `claude-sonnet-5-5` | medium | fora da seleção do usuário |
| T-055 | Painel da loja na tela e forja por IA desligada | `claude-sonnet-5-5` | medium | fora da seleção do usuário |

## Gestão de branches e commits

1. branch de trabalho `spec/be14-loja-de-armas` criada do ponto atual (se ainda não existir)
2. cada faixa nasce dela como branch própria e roda no seu worktree — **1 tarefa = 1 commit** (`T-xxx feature: título`)
3. terminou a onda → merge `--no-ff` de cada faixa de volta, na ordem; conflito interrompe a faixa e pede resolução humana
4. faixa mesclada → worktree removido, branch apagada, tarefa marcada `[concluida]` no tasks.md
5. gate final na branch de trabalho: `onp-spec verify be14-loja-de-armas` + `onp-spec audit --ci` — **exit 0 ou não está pronto**

## Como executar

### ▶ Execução — Claude Code headless

```bash
bash .spec/features/be14-loja-de-armas/executar-tarefas.sh
```

Cada faixa roda `claude -p` com **janela de contexto limpa**, no seu worktree, com
`--model` e `--effort` já definidos por tarefa e permissões `acceptEdits`. Os prompts exatos estão
embutidos no script — quer rodar uma faixa na mão, é só copiá-los de lá.
Logs: `../onp-worktrees/your-magic-be14-loja-de-armas-logs/`.

### 📣 Acompanhamento — tabela + resumo no chat (a cada 1 min)

O script roda em **background**: o agente AVISA o usuário antes de iniciar e,
enquanto roda, posta no chat a cada ~1 minuto a **tabela de andamento** (qual
tarefa está rodando, qual não está, o que concluiu/falhou) junto com o
**resumo geral de andamento** (escrito por IA; sem IA, o motor resume). Ao
final, o usuário recebe o resumo completo da execução. A qualquer momento:

```bash
onp-spec resumo be14-loja-de-armas --tabela   # a tabela de andamento
onp-spec resumo be14-loja-de-armas            # o resumo em texto
```

