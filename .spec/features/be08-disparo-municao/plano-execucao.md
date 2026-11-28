# Plano de execução — be08-disparo-municao

> gerado por `onp-spec plano` em 2026-11-28 13:06 — NÃO edite à mão;
> mudou tasks.md ou a config? Regenere: `onp-spec plano be08-disparo-municao`

## Resumo — o que vai acontecer

- **6 tarefa(s) pendente(s)**: 6 em 6 faixa(s) paralela(s) + 0 sequencial(is)
- **1 faixa = 1 worktree + 1 branch + 1 janela de contexto limpa** — faixas não compartilham nenhum arquivo entre si
- prefere outra seleção ou uma após a outra? Regenere com `onp-spec plano be08-disparo-municao --paralelizar T-xxx,T-yyy` ou `--sequencial`
- tudo acontece na branch de trabalho `spec/be08-disparo-municao`; levar para a main é decisão sua

## Faixas e ondas

### Onda 1 — faixa-1 ∥ faixa-2 ∥ faixa-3

#### faixa-1 — branch `spec/be08-disparo-municao-faixa-1` — worktree `../onp-worktrees/your-magic-be08-be08-disparo-municao-faixa-1`

| tarefa | título | modelo | esforço | arquivos |
|---|---|---|---|---|
| T-028 | Contrato: campos de munição, projétil e mensagens | `claude-sonnet-5-5` | medium | `app/lib/weapon-fields.ts`, `app/types/weapon.ts`, `app/types/cave.ts`, `app/lib/room-messages.ts` |

#### faixa-2 — branch `spec/be08-disparo-municao-faixa-2` — worktree `../onp-worktrees/your-magic-be08-be08-disparo-municao-faixa-2`

| tarefa | título | modelo | esforço | arquivos |
|---|---|---|---|---|
| T-029 | Regras da arma: munição dentro dos limites | `claude-sonnet-5-5` | low | `app/game/weapon.ts`, `__tests__/game/weapon.test.ts`, `__tests__/services/weapon-generator.test.ts` |

#### faixa-3 — branch `spec/be08-disparo-municao-faixa-3` — worktree `../onp-worktrees/your-magic-be08-be08-disparo-municao-faixa-3`

| tarefa | título | modelo | esforço | arquivos |
|---|---|---|---|---|
| T-030 | Motor: projéteis, munição, recarga e uma construção por vez | `claude-sonnet-5-5` | high | `app/game/projectile.ts`, `app/game/cave.ts`, `app/game/forge.ts`, `app/game/vision.ts`, `__tests__/game/cave-projectile.test.ts`, `__tests__/game/cave-forge.test.ts` |

### Onda 2 — faixa-4 ∥ faixa-5 ∥ faixa-6

#### faixa-4 — branch `spec/be08-disparo-municao-faixa-4` — worktree `../onp-worktrees/your-magic-be08-be08-disparo-municao-faixa-4`

| tarefa | título | modelo | esforço | arquivos |
|---|---|---|---|---|
| T-031 | Servidor: relógio do jogo, recarga e recusa de nova construção | `claude-sonnet-5-5` | medium | `app/services/cave-session.ts`, `app/services/room-socket.ts`, `app/services/weapon-generator.ts`, `__tests__/services/projectile-socket.test.ts`, `__tests__/services/forge-socket.test.ts` |

#### faixa-5 — branch `spec/be08-disparo-municao-faixa-5` — worktree `../onp-worktrees/your-magic-be08-be08-disparo-municao-faixa-5`

| tarefa | título | modelo | esforço | arquivos |
|---|---|---|---|---|
| T-032 | Tela: projétil, munição, tecla R e progresso na forja | `claude-sonnet-5-5` | high | `app/components/cave/projectile-sprite.tsx`, `app/components/cave/forge-progress.tsx`, `app/components/cave/ammo-status.tsx`, `app/components/cave/cave-view.tsx`, `app/components/cave/weapon-bar.tsx`, `app/components/cave/weapon-forge.tsx`, `app/hooks/use-move-keys.ts`, `app/hooks/use-room.ts`, `app/page.tsx`, `__tests__/components/projectile-sprite.test.tsx`, `__tests__/components/forge-progress.test.tsx`, `__tests__/components/ammo-status.test.tsx` |

#### faixa-6 — branch `spec/be08-disparo-municao-faixa-6` — worktree `../onp-worktrees/your-magic-be08-be08-disparo-municao-faixa-6`

| tarefa | título | modelo | esforço | arquivos |
|---|---|---|---|---|
| T-033 | E2E do disparo, da munição e da forja | `claude-sonnet-5-5` | medium | `app/tests/disparo.spec.ts`, `app/tests/forja.spec.ts` |

## Gestão de branches e commits

1. branch de trabalho `spec/be08-disparo-municao` criada do ponto atual (se ainda não existir)
2. cada faixa nasce dela como branch própria e roda no seu worktree — **1 tarefa = 1 commit** (`T-xxx feature: título`)
3. terminou a onda → merge `--no-ff` de cada faixa de volta, na ordem; conflito interrompe a faixa e pede resolução humana
4. faixa mesclada → worktree removido, branch apagada, tarefa marcada `[concluida]` no tasks.md
5. gate final na branch de trabalho: `onp-spec verify be08-disparo-municao` + `onp-spec audit --ci` — **exit 0 ou não está pronto**

## Como executar

### ▶ Execução — Claude Code headless

```bash
bash .spec/features/be08-disparo-municao/executar-tarefas.sh
```

Cada faixa roda `claude -p` com **janela de contexto limpa**, no seu worktree, com
`--model` e `--effort` já definidos por tarefa e permissões `acceptEdits`. Os prompts exatos estão
embutidos no script — quer rodar uma faixa na mão, é só copiá-los de lá.
Logs: `../onp-worktrees/your-magic-be08-be08-disparo-municao-logs/`.

### 📣 Acompanhamento — tabela + resumo no chat (a cada 1 min)

O script roda em **background**: o agente AVISA o usuário antes de iniciar e,
enquanto roda, posta no chat a cada ~1 minuto a **tabela de andamento** (qual
tarefa está rodando, qual não está, o que concluiu/falhou) junto com o
**resumo geral de andamento** (escrito por IA; sem IA, o motor resume). Ao
final, o usuário recebe o resumo completo da execução. A qualquer momento:

```bash
onp-spec resumo be08-disparo-municao --tabela   # a tabela de andamento
onp-spec resumo be08-disparo-municao            # o resumo em texto
```

