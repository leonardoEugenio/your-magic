# Plano de execução — be37-armaduras-de-pedra

> gerado por `onp-spec plano` em 2026-12-01 01:47 — NÃO edite à mão;
> mudou tasks.md ou a config? Regenere: `onp-spec plano be37-armaduras-de-pedra`

## Resumo — o que vai acontecer

- **3 tarefa(s) pendente(s)**: 3 em 3 faixa(s) paralela(s) + 0 sequencial(is)
- **1 faixa = 1 worktree + 1 branch + 1 janela de contexto limpa** — faixas não compartilham nenhum arquivo entre si
- prefere outra seleção ou uma após a outra? Regenere com `onp-spec plano be37-armaduras-de-pedra --paralelizar T-xxx,T-yyy` ou `--sequencial`
- tudo acontece na branch de trabalho `spec/be37-armaduras-de-pedra`; levar para a main é decisão sua

## Faixas e ondas

### Onda 1 — faixa-1 ∥ faixa-2 ∥ faixa-3

#### faixa-1 — branch `spec/be37-armaduras-de-pedra-faixa-1` — worktree `../onp-worktrees/your-magic-be37-armaduras-de-pedra-faixa-1`

| tarefa | título | modelo | esforço | arquivos |
|---|---|---|---|---|
| T-144 | Regras das armaduras no motor e na loja | `claude-sonnet-5-5` | high | `app/game/armor.ts`, `app/types/weapon.ts`, `app/types/shop.ts`, `app/game/shop-catalog.ts`, `app/game/shop.ts`, `app/game/inventory.ts`, `app/game/health.ts`, `app/game/projectile.ts`, `app/game/knockback.ts`, `app/game/dash.ts`, `app/game/cave.ts`, `__tests__/game/be37-armaduras.test.ts` |

#### faixa-2 — branch `spec/be37-armaduras-de-pedra-faixa-2` — worktree `../onp-worktrees/your-magic-be37-armaduras-de-pedra-faixa-2`

| tarefa | título | modelo | esforço | arquivos |
|---|---|---|---|---|
| T-145 | Arte de pedra: ícones e corpo das três armaduras | `claude-sonnet-5-5` | high | `.claude/skills/pixel-art/kit/pixel.mjs`, `.claude/skills/pixel-art/arte/itens/itens.mjs`, `.claude/skills/pixel-art/arte/personagens/aventureiro.mjs`, `.claude/skills/pixel-art/arte/personagens/armaduras.mjs`, `public/sprites/itens`, `public/sprites/personagens`, `.claude/skills/pixel-art/prontos` |

#### faixa-3 — branch `spec/be37-armaduras-de-pedra-faixa-3` — worktree `../onp-worktrees/your-magic-be37-armaduras-de-pedra-faixa-3`

| tarefa | título | modelo | esforço | arquivos |
|---|---|---|---|---|
| T-146 | Armadura no boneco, no Tab e na previsão do passo | `claude-sonnet-5-5` | medium | `app/game/vision.ts`, `app/types/cave.ts`, `app/lib/sprites.ts`, `app/lib/actor-scene.ts`, `app/lib/weapon-art.ts`, `app/lib/scope-view.ts`, `app/components/cave/inventory-hero.tsx`, `app/components/cave/inventory-screen.tsx`, `app/components/cave/status-bars.tsx`, `app/components/cave/health-bar.tsx`, `app/components/cave/player-sprite.tsx`, `__tests__/lib/be37-armadura-visual.test.ts` |

## Gestão de branches e commits

1. branch de trabalho `spec/be37-armaduras-de-pedra` criada do ponto atual (se ainda não existir)
2. cada faixa nasce dela como branch própria e roda no seu worktree — **1 tarefa = 1 commit** (`T-xxx feature: título`)
3. terminou a onda → merge `--no-ff` de cada faixa de volta, na ordem; conflito interrompe a faixa e pede resolução humana
4. faixa mesclada → worktree removido, branch apagada, tarefa marcada `[concluida]` no tasks.md
5. gate final na branch de trabalho: `onp-spec verify be37-armaduras-de-pedra` + `onp-spec audit --ci` — **exit 0 ou não está pronto**

## Como executar

### ▶ Execução — Claude Code headless

```bash
bash .spec/features/be37-armaduras-de-pedra/executar-tarefas.sh
```

Cada faixa roda `claude -p` com **janela de contexto limpa**, no seu worktree, com
`--model` e `--effort` já definidos por tarefa e permissões `acceptEdits`. Os prompts exatos estão
embutidos no script — quer rodar uma faixa na mão, é só copiá-los de lá.
Logs: `../onp-worktrees/your-magic-be37-armaduras-de-pedra-logs/`.

### 📣 Acompanhamento — tabela + resumo no chat (a cada 1 min)

O script roda em **background**: o agente AVISA o usuário antes de iniciar e,
enquanto roda, posta no chat a cada ~1 minuto a **tabela de andamento** (qual
tarefa está rodando, qual não está, o que concluiu/falhou) junto com o
**resumo geral de andamento** (escrito por IA; sem IA, o motor resume). Ao
final, o usuário recebe o resumo completo da execução. A qualquer momento:

```bash
onp-spec resumo be37-armaduras-de-pedra --tabela   # a tabela de andamento
onp-spec resumo be37-armaduras-de-pedra            # o resumo em texto
```

