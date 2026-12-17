# Plano de execução — be44-hud-informacoes

> gerado por `onp-spec plano` em 2026-12-01 22:20 — NÃO edite à mão;
> mudou tasks.md ou a config? Regenere: `onp-spec plano be44-hud-informacoes --paralelizar T-176,T-177`

## Resumo — o que vai acontecer

- **5 tarefa(s) pendente(s)**: 2 em 2 faixa(s) paralela(s) + 3 sequencial(is) (1 já concluída(s): T-175)
- **seleção do usuário**: paralelizar só T-176, T-177 — as demais rodam uma após a outra, ao final
- **1 faixa = 1 worktree + 1 branch + 1 janela de contexto limpa** — faixas não compartilham nenhum arquivo entre si
- prefere outra seleção ou uma após a outra? Regenere com `onp-spec plano be44-hud-informacoes --paralelizar T-xxx,T-yyy` ou `--sequencial`
- tudo acontece na branch de trabalho `spec/be44-hud-informacoes`; levar para a main é decisão sua

## Faixas e ondas

### Onda 1 — faixa-1 ∥ faixa-2

#### faixa-1 — branch `spec/be44-hud-informacoes-faixa-1` — worktree `../onp-worktrees/your-magic-be44-hud-informacoes-faixa-1`

| tarefa | título | modelo | esforço | arquivos |
|---|---|---|---|---|
| T-176 | Só a munição da arma da mão, e vida/munição na largura da barra de itens | `opus` | medium | `app/components/cave/status-bars.tsx`, `app/components/cave/weapon-bar.tsx`, `app/page.tsx`, `__tests__/components/be44-municao-da-mao.test.tsx`, `__tests__/components/be23-barras.test.tsx`, `app/tests/be44-hud.spec.ts` |

#### faixa-2 — branch `spec/be44-hud-informacoes-faixa-2` — worktree `../onp-worktrees/your-magic-be44-hud-informacoes-faixa-2`

| tarefa | título | modelo | esforço | arquivos |
|---|---|---|---|---|
| T-177 | Placar em pixel art que comemora o ponto | `opus` | medium | `app/components/cave/score-board.tsx`, `app/globals.css`, `__tests__/components/be44-placar.test.tsx`, `__tests__/components/be42-placar.test.tsx` |

## Tarefas sequenciais (após as ondas, na árvore principal)

| tarefa | título | modelo | esforço | por que sequencial |
|---|---|---|---|---|
| T-178 | Topo novo e menu do jogo (Esc ou ícone) | `opus` | high | fora da seleção do usuário |
| T-179 | Balões de ajuda em cima do que se vai usar | `opus` | high | fora da seleção do usuário |
| T-180 | Roda de construção com C | `opus` | high | fora da seleção do usuário |

## Gestão de branches e commits

1. branch de trabalho `spec/be44-hud-informacoes` criada do ponto atual (se ainda não existir)
2. cada faixa nasce dela como branch própria e roda no seu worktree — **1 tarefa = 1 commit** (`T-xxx feature: título`)
3. terminou a onda → merge `--no-ff` de cada faixa de volta, na ordem; conflito interrompe a faixa e pede resolução humana
4. faixa mesclada → worktree removido, branch apagada, tarefa marcada `[concluida]` no tasks.md
5. gate final na branch de trabalho: `onp-spec verify be44-hud-informacoes` + `onp-spec audit --ci` — **exit 0 ou não está pronto**

## Como executar

### ▶ Execução — Claude Code headless

```bash
bash .spec/features/be44-hud-informacoes/executar-tarefas.sh
```

Cada faixa roda `claude -p` com **janela de contexto limpa**, no seu worktree, com
`--model` e `--effort` já definidos por tarefa e permissões `acceptEdits`. Os prompts exatos estão
embutidos no script — quer rodar uma faixa na mão, é só copiá-los de lá.
Logs: `../onp-worktrees/your-magic-be44-hud-informacoes-logs/`.

### 📣 Acompanhamento — tabela + resumo no chat (a cada 1 min)

O script roda em **background**: o agente AVISA o usuário antes de iniciar e,
enquanto roda, posta no chat a cada ~1 minuto a **tabela de andamento** (qual
tarefa está rodando, qual não está, o que concluiu/falhou) junto com o
**resumo geral de andamento** (escrito por IA; sem IA, o motor resume). Ao
final, o usuário recebe o resumo completo da execução. A qualquer momento:

```bash
onp-spec resumo be44-hud-informacoes --tabela   # a tabela de andamento
onp-spec resumo be44-hud-informacoes            # o resumo em texto
```

