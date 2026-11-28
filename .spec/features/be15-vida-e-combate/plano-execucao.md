# Plano de execução — be15-vida-e-combate

> gerado por `onp-spec plano` em 2026-11-28 19:12 — NÃO edite à mão;
> mudou tasks.md ou a config? Regenere: `onp-spec plano be15-vida-e-combate`

## Resumo — o que vai acontecer

- **7 tarefa(s) pendente(s)**: 7 em 4 faixa(s) paralela(s) + 0 sequencial(is)
- **1 faixa = 1 worktree + 1 branch + 1 janela de contexto limpa** — faixas não compartilham nenhum arquivo entre si
- prefere outra seleção ou uma após a outra? Regenere com `onp-spec plano be15-vida-e-combate --paralelizar T-xxx,T-yyy` ou `--sequencial`
- tudo acontece na branch de trabalho `spec/be15-vida-e-combate`; levar para a main é decisão sua

## Faixas e ondas

### Onda 1 — faixa-1 ∥ faixa-2 ∥ faixa-3

#### faixa-1 — branch `spec/be15-vida-e-combate-faixa-1` — worktree `../onp-worktrees/your-magic-be15-vida-e-combate-faixa-1`

| tarefa | título | modelo | esforço | arquivos |
|---|---|---|---|---|
| T-058 | Contrato, vida no motor e catálogo novo | `claude-sonnet-5-5` | medium | `app/types/cave.ts`, `app/types/weapon.ts`, `app/game/spawn.ts`, `app/game/health.ts`, `app/game/cave.ts`, `app/game/vision.ts`, `app/game/shop.ts`, `__tests__/game/health.test.ts` |

#### faixa-2 — branch `spec/be15-vida-e-combate-faixa-2` — worktree `../onp-worktrees/your-magic-be15-vida-e-combate-faixa-2`

| tarefa | título | modelo | esforço | arquivos |
|---|---|---|---|---|
| T-059 | Dash de Espada e Picareta | `claude-sonnet-5-5` | medium | `app/game/melee.ts`, `__tests__/game/dash.test.ts` |

#### faixa-3 — branch `spec/be15-vida-e-combate-faixa-3` — worktree `../onp-worktrees/your-magic-be15-vida-e-combate-faixa-3`

| tarefa | título | modelo | esforço | arquivos |
|---|---|---|---|---|
| T-060 | Flechas e balas ferem; trava da recarga da pistola | `claude-sonnet-5-5` | medium | `app/game/projectile.ts`, `app/services/cave-session.ts`, `__tests__/game/projectile-damage.test.ts` |
| T-061 | C4 fere por distância, empilha e registra a explosão | `claude-sonnet-5-5` | medium | `app/game/charge.ts`, `app/services/cave-session.ts`, `__tests__/game/c4-damage.test.ts` |

### Onda 2 — faixa-4

#### faixa-4 — branch `spec/be15-vida-e-combate-faixa-4` — worktree `../onp-worktrees/your-magic-be15-vida-e-combate-faixa-4`

| tarefa | título | modelo | esforço | arquivos |
|---|---|---|---|---|
| T-062 | Barra de vida no HUD e sobre os bonecos | `claude-sonnet-5-5` | low | `app/components/cave/health-bar.tsx`, `app/components/cave/cave-hud.tsx`, `app/components/cave/player-sprite.tsx`, `__tests__/components/health-bar.test.tsx` |
| T-063 | Animação do tiro da pistola e do dash | `claude-sonnet-5-5` | medium | `app/components/cave/projectile-sprite.tsx`, `app/components/cave/player-sprite.tsx`, `app/hooks/use-cave-motion.ts`, `app/globals.css`, `__tests__/components/combat-animations.test.tsx` |
| T-064 | Partículas da explosão e tremor de tela | `claude-sonnet-5-5` | medium | `app/components/cave/explosion-burst.tsx`, `app/components/cave/cave-world.tsx`, `app/components/cave/cave-view.tsx`, `app/globals.css`, `__tests__/components/explosion.test.tsx` |

## Gestão de branches e commits

1. branch de trabalho `spec/be15-vida-e-combate` criada do ponto atual (se ainda não existir)
2. cada faixa nasce dela como branch própria e roda no seu worktree — **1 tarefa = 1 commit** (`T-xxx feature: título`)
3. terminou a onda → merge `--no-ff` de cada faixa de volta, na ordem; conflito interrompe a faixa e pede resolução humana
4. faixa mesclada → worktree removido, branch apagada, tarefa marcada `[concluida]` no tasks.md
5. gate final na branch de trabalho: `onp-spec verify be15-vida-e-combate` + `onp-spec audit --ci` — **exit 0 ou não está pronto**

## Como executar

### ▶ Execução — Claude Code headless

```bash
bash .spec/features/be15-vida-e-combate/executar-tarefas.sh
```

Cada faixa roda `claude -p` com **janela de contexto limpa**, no seu worktree, com
`--model` e `--effort` já definidos por tarefa e permissões `acceptEdits`. Os prompts exatos estão
embutidos no script — quer rodar uma faixa na mão, é só copiá-los de lá.
Logs: `../onp-worktrees/your-magic-be15-vida-e-combate-logs/`.

### 📣 Acompanhamento — tabela + resumo no chat (a cada 1 min)

O script roda em **background**: o agente AVISA o usuário antes de iniciar e,
enquanto roda, posta no chat a cada ~1 minuto a **tabela de andamento** (qual
tarefa está rodando, qual não está, o que concluiu/falhou) junto com o
**resumo geral de andamento** (escrito por IA; sem IA, o motor resume). Ao
final, o usuário recebe o resumo completo da execução. A qualquer momento:

```bash
onp-spec resumo be15-vida-e-combate --tabela   # a tabela de andamento
onp-spec resumo be15-vida-e-combate            # o resumo em texto
```

