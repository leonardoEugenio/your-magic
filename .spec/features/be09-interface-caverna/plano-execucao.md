# Plano de execução — be09-interface-caverna

> gerado por `onp-spec plano` em 2026-11-28 13:12 — NÃO edite à mão;
> mudou tasks.md ou a config? Regenere: `onp-spec plano be09-interface-caverna --paralelizar T-034,T-035,T-036`

## Resumo — o que vai acontecer

- **9 tarefa(s) pendente(s)**: 3 em 3 faixa(s) paralela(s) + 6 sequencial(is)
- **seleção do usuário**: paralelizar só T-034, T-035, T-036 — as demais rodam uma após a outra, ao final
- **1 faixa = 1 worktree + 1 branch + 1 janela de contexto limpa** — faixas não compartilham nenhum arquivo entre si
- prefere outra seleção ou uma após a outra? Regenere com `onp-spec plano be09-interface-caverna --paralelizar T-xxx,T-yyy` ou `--sequencial`
- tudo acontece na branch de trabalho `spec/be09-interface-caverna`; levar para a main é decisão sua

## Faixas e ondas

### Onda 1 — faixa-1 ∥ faixa-2 ∥ faixa-3

#### faixa-1 — branch `spec/be09-interface-caverna-faixa-1` — worktree `../onp-worktrees/your-magic-be09-interface-caverna-faixa-1`

| tarefa | título | modelo | esforço | arquivos |
|---|---|---|---|---|
| T-034 | HUD superior compacto | `claude-sonnet-5-5` | medium | `app/components/cave/cave-hud.tsx`, `app/components/cave/hud-icons.tsx`, `app/tests/interface-hud.spec.ts` |

#### faixa-2 — branch `spec/be09-interface-caverna-faixa-2` — worktree `../onp-worktrees/your-magic-be09-interface-caverna-faixa-2`

| tarefa | título | modelo | esforço | arquivos |
|---|---|---|---|---|
| T-035 | Barra de armas em pixel art | `claude-sonnet-5-5` | medium | `app/components/cave/weapon-bar.tsx`, `__tests__/components/weapon-bar.test.tsx` |

#### faixa-3 — branch `spec/be09-interface-caverna-faixa-3` — worktree `../onp-worktrees/your-magic-be09-interface-caverna-faixa-3`

| tarefa | título | modelo | esforço | arquivos |
|---|---|---|---|---|
| T-036 | Forja com carregamento, erro e sucesso com custo | `claude-sonnet-5-5` | medium | `app/components/cave/weapon-forge.tsx`, `app/hooks/use-room.ts`, `__tests__/components/weapon-forge.test.tsx`, `app/tests/interface-forja.spec.ts` |

## Tarefas sequenciais (após as ondas, na árvore principal)

| tarefa | título | modelo | esforço | por que sequencial |
|---|---|---|---|---|
| T-028 | Raio de visão de 7 células e origem da janela na view | `claude-sonnet-5-5` | medium | fora da seleção do usuário |
| T-029 | Estrutura de tela cheia em três faixas | `claude-sonnet-5-5` | high | fora da seleção do usuário |
| T-030 | Chão com pedrinhas e paredes de pedra em SVG | `claude-sonnet-5-5` | high | fora da seleção do usuário |
| T-031 | Luz suave e área explorada | `claude-sonnet-5-5` | high | fora da seleção do usuário |
| T-032 | Bandeiras como objetos do jogo | `claude-sonnet-5-5` | medium | fora da seleção do usuário |
| T-033 | Boneco com braços, idle e círculo mágico | `claude-sonnet-5-5` | high | fora da seleção do usuário |

## Gestão de branches e commits

1. branch de trabalho `spec/be09-interface-caverna` criada do ponto atual (se ainda não existir)
2. cada faixa nasce dela como branch própria e roda no seu worktree — **1 tarefa = 1 commit** (`T-xxx feature: título`)
3. terminou a onda → merge `--no-ff` de cada faixa de volta, na ordem; conflito interrompe a faixa e pede resolução humana
4. faixa mesclada → worktree removido, branch apagada, tarefa marcada `[concluida]` no tasks.md
5. gate final na branch de trabalho: `onp-spec verify be09-interface-caverna` + `onp-spec audit --ci` — **exit 0 ou não está pronto**

## Como executar

### ▶ Execução — Claude Code headless

```bash
bash .spec/features/be09-interface-caverna/executar-tarefas.sh
```

Cada faixa roda `claude -p` com **janela de contexto limpa**, no seu worktree, com
`--model` e `--effort` já definidos por tarefa e permissões `acceptEdits`. Os prompts exatos estão
embutidos no script — quer rodar uma faixa na mão, é só copiá-los de lá.
Logs: `../onp-worktrees/your-magic-be09-interface-caverna-logs/`.

### 📣 Acompanhamento — tabela + resumo no chat (a cada 1 min)

O script roda em **background**: o agente AVISA o usuário antes de iniciar e,
enquanto roda, posta no chat a cada ~1 minuto a **tabela de andamento** (qual
tarefa está rodando, qual não está, o que concluiu/falhou) junto com o
**resumo geral de andamento** (escrito por IA; sem IA, o motor resume). Ao
final, o usuário recebe o resumo completo da execução. A qualquer momento:

```bash
onp-spec resumo be09-interface-caverna --tabela   # a tabela de andamento
onp-spec resumo be09-interface-caverna            # o resumo em texto
```

