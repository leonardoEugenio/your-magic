# Plano de execução — be20-otimiza-visao

> gerado por `onp-spec plano` em 2026-11-29 00:16 — NÃO edite à mão;
> mudou tasks.md ou a config? Regenere: `onp-spec plano be20-otimiza-visao --paralelizar T-087,T-089`

## Resumo — o que vai acontecer

- **4 tarefa(s) pendente(s)**: 2 em 2 faixa(s) paralela(s) + 2 sequencial(is)
- **seleção do usuário**: paralelizar só T-087, T-089 — as demais rodam uma após a outra, ao final
- **1 faixa = 1 worktree + 1 branch + 1 janela de contexto limpa** — faixas não compartilham nenhum arquivo entre si
- prefere outra seleção ou uma após a outra? Regenere com `onp-spec plano be20-otimiza-visao --paralelizar T-xxx,T-yyy` ou `--sequencial`
- tudo acontece na branch de trabalho `spec/be20-otimiza-visao`; levar para a main é decisão sua

## Faixas e ondas

### Onda 1 — faixa-1 ∥ faixa-2

#### faixa-1 — branch `spec/be20-otimiza-visao-faixa-1` — worktree `../onp-worktrees/your-magic-be20-otimiza-visao-faixa-1`

| tarefa | título | modelo | esforço | arquivos |
|---|---|---|---|---|
| T-087 | Servidor: visão guardada por jogador e linha de visão sem alocação | `claude-sonnet-5-5` | medium | `app/game/vision.ts`, `app/game/line-of-sight.ts`, `__tests__/game/be20-visao-rapida.test.ts` |

#### faixa-2 — branch `spec/be20-otimiza-visao-faixa-2` — worktree `../onp-worktrees/your-magic-be20-otimiza-visao-faixa-2`

| tarefa | título | modelo | esforço | arquivos |
|---|---|---|---|---|
| T-089 | Cliente: sombra do tamanho do mapa, escrita direto na imagem | `claude-sonnet-5-5` | medium | `app/lib/light-map.ts`, `app/lib/cave-scene.ts`, `__tests__/lib/be17-light-map.test.ts`, `__tests__/lib/be20-sombra-leve.test.ts` |

## Tarefas sequenciais (após as ondas, na árvore principal)

| tarefa | título | modelo | esforço | por que sequencial |
|---|---|---|---|---|
| T-088 | Rede: mandar a visão do mapa só quando muda | `claude-sonnet-5-5` | low | fora da seleção do usuário |
| T-090 | Rede: a mira entra no próximo tick | `claude-sonnet-5-5` | low | fora da seleção do usuário |

## Gestão de branches e commits

1. branch de trabalho `spec/be20-otimiza-visao` criada do ponto atual (se ainda não existir)
2. cada faixa nasce dela como branch própria e roda no seu worktree — **1 tarefa = 1 commit** (`T-xxx feature: título`)
3. terminou a onda → merge `--no-ff` de cada faixa de volta, na ordem; conflito interrompe a faixa e pede resolução humana
4. faixa mesclada → worktree removido, branch apagada, tarefa marcada `[concluida]` no tasks.md
5. gate final na branch de trabalho: `onp-spec verify be20-otimiza-visao` + `onp-spec audit --ci` — **exit 0 ou não está pronto**

## Como executar

### ▶ Execução — Claude Code headless

```bash
bash .spec/features/be20-otimiza-visao/executar-tarefas.sh
```

Cada faixa roda `claude -p` com **janela de contexto limpa**, no seu worktree, com
`--model` e `--effort` já definidos por tarefa e permissões `acceptEdits`. Os prompts exatos estão
embutidos no script — quer rodar uma faixa na mão, é só copiá-los de lá.
Logs: `../onp-worktrees/your-magic-be20-otimiza-visao-logs/`.

### 📣 Acompanhamento — tabela + resumo no chat (a cada 1 min)

O script roda em **background**: o agente AVISA o usuário antes de iniciar e,
enquanto roda, posta no chat a cada ~1 minuto a **tabela de andamento** (qual
tarefa está rodando, qual não está, o que concluiu/falhou) junto com o
**resumo geral de andamento** (escrito por IA; sem IA, o motor resume). Ao
final, o usuário recebe o resumo completo da execução. A qualquer momento:

```bash
onp-spec resumo be20-otimiza-visao --tabela   # a tabela de andamento
onp-spec resumo be20-otimiza-visao            # o resumo em texto
```

