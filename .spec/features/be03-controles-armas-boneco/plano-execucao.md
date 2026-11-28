# Plano de execução — be03-controles-armas-boneco

> gerado por `onp-spec plano` em 2026-11-28 05:52 — NÃO edite à mão;
> mudou tasks.md ou a config? Regenere: `onp-spec plano be03-controles-armas-boneco`

## Resumo — o que vai acontecer

- **5 tarefa(s) pendente(s)**: 5 em 4 faixa(s) paralela(s) + 0 sequencial(is)
- **1 faixa = 1 worktree + 1 branch + 1 janela de contexto limpa** — faixas não compartilham nenhum arquivo entre si
- prefere outra seleção ou uma após a outra? Regenere com `onp-spec plano be03-controles-armas-boneco --paralelizar T-xxx,T-yyy` ou `--sequencial`
- tudo acontece na branch de trabalho `spec/be03-controles-armas-boneco`; levar para a main é decisão sua

## Faixas e ondas

### Onda 1 — faixa-1 ∥ faixa-2 ∥ faixa-3

#### faixa-1 — branch `spec/be03-controles-armas-boneco-faixa-1` — worktree `../onp-worktrees/your-magic-be03-controles-armas-boneco-faixa-1`

| tarefa | título | modelo | esforço | arquivos |
|---|---|---|---|---|
| T-009 | Regras: virar, bater com Espaço e barra de armas | `claude-sonnet-5-5` | high | `app/game/cave.ts`, `__tests__/game/cave.test.ts` |
| T-011 | Servidor: mensagens de bater e trocar de arma | `claude-sonnet-5-5` | medium | `app/game/cave.ts`, `app/services/cave-session.ts`, `app/services/room-socket.ts`, `__tests__/services/cave-socket.test.ts` |

#### faixa-2 — branch `spec/be03-controles-armas-boneco-faixa-2` — worktree `../onp-worktrees/your-magic-be03-controles-armas-boneco-faixa-2`

| tarefa | título | modelo | esforço | arquivos |
|---|---|---|---|---|
| T-010 | Visão: estado do boneco e da barra na view | `claude-sonnet-5-5` | medium | `app/game/vision.ts`, `__tests__/game/vision.test.ts` |

#### faixa-3 — branch `spec/be03-controles-armas-boneco-faixa-3` — worktree `../onp-worktrees/your-magic-be03-controles-armas-boneco-faixa-3`

| tarefa | título | modelo | esforço | arquivos |
|---|---|---|---|---|
| T-012 | Tela cheia, botão de trocar de time, barra de armas e teclas | `claude-sonnet-5-5` | high | `app/page.tsx`, `app/hooks/use-room.ts`, `app/hooks/use-move-keys.ts`, `app/components/cave/weapon-bar.tsx`, `app/components/cave/cave-hud.tsx`, `app/tests/caverna.spec.ts`, `app/tests/sala.spec.ts`, `app/tests/controles.spec.ts` |

### Onda 2 — faixa-4

#### faixa-4 — branch `spec/be03-controles-armas-boneco-faixa-4` — worktree `../onp-worktrees/your-magic-be03-controles-armas-boneco-faixa-4`

| tarefa | título | modelo | esforço | arquivos |
|---|---|---|---|---|
| T-013 | Boneco: corpo, rosto, braços, pernas, arma e nome | `claude-sonnet-5-5` | medium | `app/components/cave/player-sprite.tsx`, `app/components/cave/cave-view.tsx`, `app/tests/boneco.spec.ts` |

## Gestão de branches e commits

1. branch de trabalho `spec/be03-controles-armas-boneco` criada do ponto atual (se ainda não existir)
2. cada faixa nasce dela como branch própria e roda no seu worktree — **1 tarefa = 1 commit** (`T-xxx feature: título`)
3. terminou a onda → merge `--no-ff` de cada faixa de volta, na ordem; conflito interrompe a faixa e pede resolução humana
4. faixa mesclada → worktree removido, branch apagada, tarefa marcada `[concluida]` no tasks.md
5. gate final na branch de trabalho: `onp-spec verify be03-controles-armas-boneco` + `onp-spec audit --ci` — **exit 0 ou não está pronto**

## Como executar

### ▶ Execução — Claude Code headless

```bash
bash .spec/features/be03-controles-armas-boneco/executar-tarefas.sh
```

Cada faixa roda `claude -p` com **janela de contexto limpa**, no seu worktree, com
`--model` e `--effort` já definidos por tarefa e permissões `acceptEdits`. Os prompts exatos estão
embutidos no script — quer rodar uma faixa na mão, é só copiá-los de lá.
Logs: `../onp-worktrees/your-magic-be03-controles-armas-boneco-logs/`.

### 📣 Acompanhamento — tabela + resumo no chat (a cada 1 min)

O script roda em **background**: o agente AVISA o usuário antes de iniciar e,
enquanto roda, posta no chat a cada ~1 minuto a **tabela de andamento** (qual
tarefa está rodando, qual não está, o que concluiu/falhou) junto com o
**resumo geral de andamento** (escrito por IA; sem IA, o motor resume). Ao
final, o usuário recebe o resumo completo da execução. A qualquer momento:

```bash
onp-spec resumo be03-controles-armas-boneco --tabela   # a tabela de andamento
onp-spec resumo be03-controles-armas-boneco            # o resumo em texto
```

