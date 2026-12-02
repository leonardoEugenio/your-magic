# Plano de execução — be45-gerenciar-inventario

> gerado por `onp-spec plano` em 2026-12-02 03:30 — NÃO edite à mão;
> mudou tasks.md ou a config? Regenere: `onp-spec plano be45-gerenciar-inventario`

## Resumo — o que vai acontecer

- **2 tarefa(s) pendente(s)**: 2 em 2 faixa(s) paralela(s) + 0 sequencial(is)
- **1 faixa = 1 worktree + 1 branch + 1 janela de contexto limpa** — faixas não compartilham nenhum arquivo entre si
- prefere outra seleção ou uma após a outra? Regenere com `onp-spec plano be45-gerenciar-inventario --paralelizar T-xxx,T-yyy` ou `--sequencial`
- tudo acontece na branch de trabalho `spec/be45-gerenciar-inventario`; levar para a main é decisão sua

## Faixas e ondas

### Onda 1 — faixa-1 ∥ faixa-2

#### faixa-1 — branch `spec/be45-gerenciar-inventario-faixa-1` — worktree `../onp-worktrees/your-magic-be45-gerenciar-inventario-faixa-1`

| tarefa | título | modelo | esforço | arquivos |
|---|---|---|---|---|
| T-186 | Servidor: vender e jogar fora um espaço do inventário | `opus` | medium | `app/types/weapon.ts`, `app/types/shop.ts`, `app/types/cave.ts`, `app/game/shop.ts`, `app/game/inventory.ts`, `app/game/ground-items.ts`, `app/game/vision.ts`, `app/lib/room-messages.ts`, `app/services/cave-session.ts`, `app/services/game-messages.ts`, `__tests__/game/be45-vender-jogar-fora.test.ts` |

#### faixa-2 — branch `spec/be45-gerenciar-inventario-faixa-2` — worktree `../onp-worktrees/your-magic-be45-gerenciar-inventario-faixa-2`

| tarefa | título | modelo | esforço | arquivos |
|---|---|---|---|---|
| T-187 | Tela: áreas "Vender" e "Jogar fora" embaixo do inventário | `opus` | medium | `app/hooks/use-item-drag.ts`, `app/components/cave/inventory-screen.tsx`, `app/components/cave/item-drop-zones.tsx`, `app/components/cave/hud-icons.tsx`, `app/page.tsx`, `__tests__/components/be45-areas-inventario.test.tsx` |

## Gestão de branches e commits

1. branch de trabalho `spec/be45-gerenciar-inventario` criada do ponto atual (se ainda não existir)
2. cada faixa nasce dela como branch própria e roda no seu worktree — **1 tarefa = 1 commit** (`T-xxx feature: título`)
3. terminou a onda → merge `--no-ff` de cada faixa de volta, na ordem; conflito interrompe a faixa e pede resolução humana
4. faixa mesclada → worktree removido, branch apagada, tarefa marcada `[concluida]` no tasks.md
5. gate final na branch de trabalho: `onp-spec verify be45-gerenciar-inventario` + `onp-spec audit --ci` — **exit 0 ou não está pronto**

## Como executar

### ▶ Execução — Claude Code headless

```bash
bash .spec/features/be45-gerenciar-inventario/executar-tarefas.sh
```

Cada faixa roda `claude -p` com **janela de contexto limpa**, no seu worktree, com
`--model` e `--effort` já definidos por tarefa e permissões `acceptEdits`. Os prompts exatos estão
embutidos no script — quer rodar uma faixa na mão, é só copiá-los de lá.
Logs: `../onp-worktrees/your-magic-be45-gerenciar-inventario-logs/`.

### 📣 Acompanhamento — tabela + resumo no chat (a cada 1 min)

O script roda em **background**: o agente AVISA o usuário antes de iniciar e,
enquanto roda, posta no chat a cada ~1 minuto a **tabela de andamento** (qual
tarefa está rodando, qual não está, o que concluiu/falhou) junto com o
**resumo geral de andamento** (escrito por IA; sem IA, o motor resume). Ao
final, o usuário recebe o resumo completo da execução. A qualquer momento:

```bash
onp-spec resumo be45-gerenciar-inventario --tabela   # a tabela de andamento
onp-spec resumo be45-gerenciar-inventario            # o resumo em texto
```

