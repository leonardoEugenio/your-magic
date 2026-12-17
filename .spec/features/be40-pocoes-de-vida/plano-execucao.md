# Plano de execução — be40-pocoes-de-vida

> gerado por `onp-spec plano` em 2026-12-01 10:25 — NÃO edite à mão;
> mudou tasks.md ou a config? Regenere: `onp-spec plano be40-pocoes-de-vida`

## Resumo — o que vai acontecer

- **3 tarefa(s) pendente(s)**: 3 em 3 faixa(s) paralela(s) + 0 sequencial(is)
- **1 faixa = 1 worktree + 1 branch + 1 janela de contexto limpa** — faixas não compartilham nenhum arquivo entre si
- prefere outra seleção ou uma após a outra? Regenere com `onp-spec plano be40-pocoes-de-vida --paralelizar T-xxx,T-yyy` ou `--sequencial`
- tudo acontece na branch de trabalho `spec/be40-pocoes-de-vida`; levar para a main é decisão sua

## Faixas e ondas

### Onda 1 — faixa-1 ∥ faixa-2 ∥ faixa-3

#### faixa-1 — branch `spec/be40-pocoes-de-vida-faixa-1` — worktree `../onp-worktrees/your-magic-be40-pocoes-de-vida-faixa-1`

| tarefa | título | modelo | esforço | arquivos |
|---|---|---|---|---|
| T-164 | Regras das poções no motor, na loja e nas mensagens | `claude-sonnet-5-5` | high | `app/game/potion.ts`, `app/types/weapon.ts`, `app/types/shop.ts`, `app/game/shop-catalog.ts`, `app/types/cave.ts`, `app/game/cave.ts`, `app/game/weapon-wait.ts`, `app/game/vision.ts`, `app/services/cave-session.ts`, `app/lib/room-messages.ts`, `app/services/game-messages.ts`, `app/types/sound.ts`, `app/lib/sound-catalog.ts`, `app/lib/shop-tabs.ts`, `__tests__/game/be40-pocoes.test.ts` |

#### faixa-2 — branch `spec/be40-pocoes-de-vida-faixa-2` — worktree `../onp-worktrees/your-magic-be40-pocoes-de-vida-faixa-2`

| tarefa | título | modelo | esforço | arquivos |
|---|---|---|---|---|
| T-165 | Arte: ícones das três poções e bolhas verdes de cura | `claude-sonnet-5-5` | medium | `.claude/skills/pixel-art/arte/itens/itens.mjs`, `.claude/skills/pixel-art/arte/efeitos/bolhas-cura.mjs`, `.claude/skills/pixel-art/SKILL.md`, `.claude/skills/pixel-art/previa`, `.claude/skills/pixel-art/prontos`, `public/sprites/itens`, `public/sprites/efeitos` |

#### faixa-3 — branch `spec/be40-pocoes-de-vida-faixa-3` — worktree `../onp-worktrees/your-magic-be40-pocoes-de-vida-faixa-3`

| tarefa | título | modelo | esforço | arquivos |
|---|---|---|---|---|
| T-166 | Poções na tela: convite do F, bolhas, ícones e som | `claude-sonnet-5-5` | medium | `app/lib/f-key.ts`, `app/components/cave/heal-hint.tsx`, `app/components/cave/chest-hint.tsx`, `app/components/cave/turret-reload-hint.tsx`, `app/components/cave/cave-hud.tsx`, `app/page.tsx`, `app/hooks/use-room.ts`, `app/lib/weapon-art.ts`, `app/lib/heal-bubbles.ts`, `app/lib/actor-scene.ts`, `app/lib/sprites.ts`, `.claude/skills/gerar-audio`, `public/sounds`, `__tests__/lib/be40-pocoes-tela.test.ts` |

## Gestão de branches e commits

1. branch de trabalho `spec/be40-pocoes-de-vida` criada do ponto atual (se ainda não existir)
2. cada faixa nasce dela como branch própria e roda no seu worktree — **1 tarefa = 1 commit** (`T-xxx feature: título`)
3. terminou a onda → merge `--no-ff` de cada faixa de volta, na ordem; conflito interrompe a faixa e pede resolução humana
4. faixa mesclada → worktree removido, branch apagada, tarefa marcada `[concluida]` no tasks.md
5. gate final na branch de trabalho: `onp-spec verify be40-pocoes-de-vida` + `onp-spec audit --ci` — **exit 0 ou não está pronto**

## Como executar

### ▶ Execução — Claude Code headless

```bash
bash .spec/features/be40-pocoes-de-vida/executar-tarefas.sh
```

Cada faixa roda `claude -p` com **janela de contexto limpa**, no seu worktree, com
`--model` e `--effort` já definidos por tarefa e permissões `acceptEdits`. Os prompts exatos estão
embutidos no script — quer rodar uma faixa na mão, é só copiá-los de lá.
Logs: `../onp-worktrees/your-magic-be40-pocoes-de-vida-logs/`.

### 📣 Acompanhamento — tabela + resumo no chat (a cada 1 min)

O script roda em **background**: o agente AVISA o usuário antes de iniciar e,
enquanto roda, posta no chat a cada ~1 minuto a **tabela de andamento** (qual
tarefa está rodando, qual não está, o que concluiu/falhou) junto com o
**resumo geral de andamento** (escrito por IA; sem IA, o motor resume). Ao
final, o usuário recebe o resumo completo da execução. A qualquer momento:

```bash
onp-spec resumo be40-pocoes-de-vida --tabela   # a tabela de andamento
onp-spec resumo be40-pocoes-de-vida            # o resumo em texto
```

