# Plano de execução — be23-barras-de-status

> gerado por `onp-spec plano` em 2026-11-29 20:17 — NÃO edite à mão;
> mudou tasks.md ou a config? Regenere: `onp-spec plano be23-barras-de-status --paralelizar T-102,T-103`

## Resumo — o que vai acontecer

- **3 tarefa(s) pendente(s)**: 2 em 2 faixa(s) paralela(s) + 1 sequencial(is)
- **seleção do usuário**: paralelizar só T-102, T-103 — as demais rodam uma após a outra, ao final
- **1 faixa = 1 worktree + 1 branch + 1 janela de contexto limpa** — faixas não compartilham nenhum arquivo entre si
- prefere outra seleção ou uma após a outra? Regenere com `onp-spec plano be23-barras-de-status --paralelizar T-xxx,T-yyy` ou `--sequencial`
- tudo acontece na branch de trabalho `spec/be23-barras-de-status`; levar para a main é decisão sua

## Faixas e ondas

### Onda 1 — faixa-1 ∥ faixa-2

#### faixa-1 — branch `spec/be23-barras-de-status-faixa-1` — worktree `../onp-worktrees/your-magic-be23-barras-de-status-faixa-1`

| tarefa | título | modelo | esforço | arquivos |
|---|---|---|---|---|
| T-102 | Servidor: espera da arma na mão na view | `claude-sonnet-5-5` | medium | `app/game/weapon-wait.ts`, `app/game/vision.ts`, `app/types/cave.ts`, `__tests__/game/be23-espera.test.ts` |

#### faixa-2 — branch `spec/be23-barras-de-status-faixa-2` — worktree `../onp-worktrees/your-magic-be23-barras-de-status-faixa-2`

| tarefa | título | modelo | esforço | arquivos |
|---|---|---|---|---|
| T-103 | Arte: moldura, preenchimentos e ícones das barras | `claude-sonnet-5-5` | medium | `.claude/skills/pixel-art/arte/hud/status.mjs`, `public/sprites/hud/status.png`, `public/sprites/hud/status.json` |

## Tarefas sequenciais (após as ondas, na árvore principal)

| tarefa | título | modelo | esforço | por que sequencial |
|---|---|---|---|---|
| T-104 | Tela: barras de vida e munição com a espera na borda | `claude-sonnet-5-5` | medium | fora da seleção do usuário |

## Gestão de branches e commits

1. branch de trabalho `spec/be23-barras-de-status` criada do ponto atual (se ainda não existir)
2. cada faixa nasce dela como branch própria e roda no seu worktree — **1 tarefa = 1 commit** (`T-xxx feature: título`)
3. terminou a onda → merge `--no-ff` de cada faixa de volta, na ordem; conflito interrompe a faixa e pede resolução humana
4. faixa mesclada → worktree removido, branch apagada, tarefa marcada `[concluida]` no tasks.md
5. gate final na branch de trabalho: `onp-spec verify be23-barras-de-status` + `onp-spec audit --ci` — **exit 0 ou não está pronto**

## Como executar

### ▶ Execução — Claude Code headless

```bash
bash .spec/features/be23-barras-de-status/executar-tarefas.sh
```

Cada faixa roda `claude -p` com **janela de contexto limpa**, no seu worktree, com
`--model` e `--effort` já definidos por tarefa e permissões `acceptEdits`. Os prompts exatos estão
embutidos no script — quer rodar uma faixa na mão, é só copiá-los de lá.
Logs: `../onp-worktrees/your-magic-be23-barras-de-status-logs/`.

### 📣 Acompanhamento — tabela + resumo no chat (a cada 1 min)

O script roda em **background**: o agente AVISA o usuário antes de iniciar e,
enquanto roda, posta no chat a cada ~1 minuto a **tabela de andamento** (qual
tarefa está rodando, qual não está, o que concluiu/falhou) junto com o
**resumo geral de andamento** (escrito por IA; sem IA, o motor resume). Ao
final, o usuário recebe o resumo completo da execução. A qualquer momento:

```bash
onp-spec resumo be23-barras-de-status --tabela   # a tabela de andamento
onp-spec resumo be23-barras-de-status            # o resumo em texto
```

