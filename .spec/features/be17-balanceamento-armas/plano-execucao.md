# Plano de execução — be17-balanceamento-armas

> gerado por `onp-spec plano` em 2026-11-28 20:32 — NÃO edite à mão;
> mudou tasks.md ou a config? Regenere: `onp-spec plano be17-balanceamento-armas`

## Resumo — o que vai acontecer

- **7 tarefa(s) pendente(s)**: 7 em 6 faixa(s) paralela(s) + 0 sequencial(is)
- **1 faixa = 1 worktree + 1 branch + 1 janela de contexto limpa** — faixas não compartilham nenhum arquivo entre si
- prefere outra seleção ou uma após a outra? Regenere com `onp-spec plano be17-balanceamento-armas --paralelizar T-xxx,T-yyy` ou `--sequencial`
- tudo acontece na branch de trabalho `spec/be17-balanceamento-armas`; levar para a main é decisão sua

## Faixas e ondas

### Onda 1 — faixa-1 ∥ faixa-2 ∥ faixa-3

#### faixa-1 — branch `spec/be17-balanceamento-armas-faixa-1` — worktree `../onp-worktrees/your-magic-be17-balanceamento-armas-faixa-1`

| tarefa | título | modelo | esforço | arquivos |
|---|---|---|---|---|
| T-073 | Contrato, catálogo novo e números da Pistola e do Arco | `claude-sonnet-5-5` | medium | `app/types/weapon.ts`, `app/types/cave.ts`, `app/game/slide.ts`, `app/game/melee.ts`, `app/game/area.ts`, `app/game/projectile.ts`, `app/game/shop.ts`, `.spec/features/be16-vida-e-combate/spec.md`, `__tests__/game/be17-pistola-arco.test.ts` |
| T-074 | Espada com faixa de 3 e Picareta que cava 4×4 | `claude-sonnet-5-5` | high | `app/game/melee.ts`, `__tests__/game/be17-espada-picareta.test.ts` |

#### faixa-2 — branch `spec/be17-balanceamento-armas-faixa-2` — worktree `../onp-worktrees/your-magic-be17-balanceamento-armas-faixa-2`

| tarefa | título | modelo | esforço | arquivos |
|---|---|---|---|---|
| T-075 | C4 empurra quem sobrevive | `claude-sonnet-5-5` | medium | `app/game/charge.ts`, `__tests__/game/be17-c4-empurrao.test.ts` |

#### faixa-3 — branch `spec/be17-balanceamento-armas-faixa-3` — worktree `../onp-worktrees/your-magic-be17-balanceamento-armas-faixa-3`

| tarefa | título | modelo | esforço | arquivos |
|---|---|---|---|---|
| T-076 | Luz do tiro e da explosão na visão do servidor | `claude-sonnet-5-5` | high | `app/game/vision.ts`, `__tests__/game/be17-luz.test.ts` |

### Onda 2 — faixa-4 ∥ faixa-5 ∥ faixa-6

#### faixa-4 — branch `spec/be17-balanceamento-armas-faixa-4` — worktree `../onp-worktrees/your-magic-be17-balanceamento-armas-faixa-4`

| tarefa | título | modelo | esforço | arquivos |
|---|---|---|---|---|
| T-077 | Tela clareia as células iluminadas | `claude-sonnet-5-5` | medium | `app/lib/light-map.ts`, `app/lib/cave-light.ts`, `app/lib/cave-scene.ts`, `__tests__/lib/be17-light-map.test.ts` |

#### faixa-5 — branch `spec/be17-balanceamento-armas-faixa-5` — worktree `../onp-worktrees/your-magic-be17-balanceamento-armas-faixa-5`

| tarefa | título | modelo | esforço | arquivos |
|---|---|---|---|---|
| T-078 | Animação do tiro e partículas da explosão | `claude-sonnet-5-5` | medium | `app/components/cave/projectile-sprite.tsx`, `app/components/cave/camera-layer.tsx`, `app/components/cave/explosion-burst.tsx`, `app/globals.css`, `__tests__/components/be17-animacoes.test.tsx` |

#### faixa-6 — branch `spec/be17-balanceamento-armas-faixa-6` — worktree `../onp-worktrees/your-magic-be17-balanceamento-armas-faixa-6`

| tarefa | título | modelo | esforço | arquivos |
|---|---|---|---|---|
| T-079 | Segurar o mouse ataca sem parar | `claude-sonnet-5-5` | low | `app/components/cave/cave-view.tsx`, `__tests__/components/be17-mouse-segurado.test.tsx` |

## Gestão de branches e commits

1. branch de trabalho `spec/be17-balanceamento-armas` criada do ponto atual (se ainda não existir)
2. cada faixa nasce dela como branch própria e roda no seu worktree — **1 tarefa = 1 commit** (`T-xxx feature: título`)
3. terminou a onda → merge `--no-ff` de cada faixa de volta, na ordem; conflito interrompe a faixa e pede resolução humana
4. faixa mesclada → worktree removido, branch apagada, tarefa marcada `[concluida]` no tasks.md
5. gate final na branch de trabalho: `onp-spec verify be17-balanceamento-armas` + `onp-spec audit --ci` — **exit 0 ou não está pronto**

## Como executar

### ▶ Execução — Claude Code headless

```bash
bash .spec/features/be17-balanceamento-armas/executar-tarefas.sh
```

Cada faixa roda `claude -p` com **janela de contexto limpa**, no seu worktree, com
`--model` e `--effort` já definidos por tarefa e permissões `acceptEdits`. Os prompts exatos estão
embutidos no script — quer rodar uma faixa na mão, é só copiá-los de lá.
Logs: `../onp-worktrees/your-magic-be17-balanceamento-armas-logs/`.

### 📣 Acompanhamento — tabela + resumo no chat (a cada 1 min)

O script roda em **background**: o agente AVISA o usuário antes de iniciar e,
enquanto roda, posta no chat a cada ~1 minuto a **tabela de andamento** (qual
tarefa está rodando, qual não está, o que concluiu/falhou) junto com o
**resumo geral de andamento** (escrito por IA; sem IA, o motor resume). Ao
final, o usuário recebe o resumo completo da execução. A qualquer momento:

```bash
onp-spec resumo be17-balanceamento-armas --tabela   # a tabela de andamento
onp-spec resumo be17-balanceamento-armas            # o resumo em texto
```

