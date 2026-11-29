# Plano de execução — be24-sons-equipamentos

> gerado por `onp-spec plano` em 2026-11-29 21:04 — NÃO edite à mão;
> mudou tasks.md ou a config? Regenere: `onp-spec plano be24-sons-equipamentos --paralelizar T-108`

## Resumo — o que vai acontecer

- **4 tarefa(s) pendente(s)**: 1 em 1 faixa(s) paralela(s) + 3 sequencial(is)
- **seleção do usuário**: paralelizar só T-108 — as demais rodam uma após a outra, ao final
- **1 faixa = 1 worktree + 1 branch + 1 janela de contexto limpa** — faixas não compartilham nenhum arquivo entre si
- prefere outra seleção ou uma após a outra? Regenere com `onp-spec plano be24-sons-equipamentos --paralelizar T-xxx,T-yyy` ou `--sequencial`
- tudo acontece na branch de trabalho `spec/be24-sons-equipamentos`; levar para a main é decisão sua

## Faixas e ondas

### Onda 1 — faixa-1

#### faixa-1 — branch `spec/be24-sons-equipamentos-faixa-1` — worktree `../onp-worktrees/your-magic-be24-sons-equipamentos-faixa-1`

| tarefa | título | modelo | esforço | arquivos |
|---|---|---|---|---|
| T-108 | Perfil de audição: volume que cai com a distância | `claude-sonnet-5-5` | medium | `app/types/sound.ts`, `app/lib/sound-schema.ts`, `app/game/sound.ts`, `__tests__/game/be24-audicao.test.ts` |

## Tarefas sequenciais (após as ondas, na árvore principal)

| tarefa | título | modelo | esforço | por que sequencial |
|---|---|---|---|---|
| T-105 | Catálogo e metadados: flecha, clique da mineradora, duração e hash | `claude-sonnet-5-5` | medium | fora da seleção do usuário |
| T-106 | Gerar as 5 variações dos 6 sons e organizar | `claude-sonnet-5-5` | medium | fora da seleção do usuário |
| T-107 | Testes da biblioteca e da não-integração | `claude-sonnet-5-5` | medium | fora da seleção do usuário |

## Gestão de branches e commits

1. branch de trabalho `spec/be24-sons-equipamentos` criada do ponto atual (se ainda não existir)
2. cada faixa nasce dela como branch própria e roda no seu worktree — **1 tarefa = 1 commit** (`T-xxx feature: título`)
3. terminou a onda → merge `--no-ff` de cada faixa de volta, na ordem; conflito interrompe a faixa e pede resolução humana
4. faixa mesclada → worktree removido, branch apagada, tarefa marcada `[concluida]` no tasks.md
5. gate final na branch de trabalho: `onp-spec verify be24-sons-equipamentos` + `onp-spec audit --ci` — **exit 0 ou não está pronto**

## Como executar

### ▶ Execução — Claude Code headless

```bash
bash .spec/features/be24-sons-equipamentos/executar-tarefas.sh
```

Cada faixa roda `claude -p` com **janela de contexto limpa**, no seu worktree, com
`--model` e `--effort` já definidos por tarefa e permissões `acceptEdits`. Os prompts exatos estão
embutidos no script — quer rodar uma faixa na mão, é só copiá-los de lá.
Logs: `../onp-worktrees/your-magic-be24-sons-equipamentos-logs/`.

### 📣 Acompanhamento — tabela + resumo no chat (a cada 1 min)

O script roda em **background**: o agente AVISA o usuário antes de iniciar e,
enquanto roda, posta no chat a cada ~1 minuto a **tabela de andamento** (qual
tarefa está rodando, qual não está, o que concluiu/falhou) junto com o
**resumo geral de andamento** (escrito por IA; sem IA, o motor resume). Ao
final, o usuário recebe o resumo completo da execução. A qualquer momento:

```bash
onp-spec resumo be24-sons-equipamentos --tabela   # a tabela de andamento
onp-spec resumo be24-sons-equipamentos            # o resumo em texto
```

