# Plano de execução — be04-animacoes-boneco

> gerado por `onp-spec plano` em 2026-11-28 06:19 — NÃO edite à mão;
> mudou tasks.md ou a config? Regenere: `onp-spec plano be04-animacoes-boneco`

## Resumo — o que vai acontecer

- **2 tarefa(s) pendente(s)**: 2 em 1 faixa(s) paralela(s) + 0 sequencial(is)
- **1 faixa = 1 worktree + 1 branch + 1 janela de contexto limpa** — faixas não compartilham nenhum arquivo entre si
- prefere outra seleção ou uma após a outra? Regenere com `onp-spec plano be04-animacoes-boneco --paralelizar T-xxx,T-yyy` ou `--sequencial`
- tudo acontece na branch de trabalho `spec/be04-animacoes-boneco`; levar para a main é decisão sua

## Faixas e ondas

### Onda 1 — faixa-1

#### faixa-1 — branch `spec/be04-animacoes-boneco-faixa-1` — worktree `../onp-worktrees/your-magic-be04-animacoes-boneco-faixa-1`

| tarefa | título | modelo | esforço | arquivos |
|---|---|---|---|---|
| T-014 | Boneco: desenho por direção, ciclo de caminhada e soco vai e volta | `claude-sonnet-5-5` | medium | `app/components/cave/player-sprite.tsx`, `app/components/cave/sprite-face.tsx`, `app/globals.css`, `app/tests/boneco.spec.ts`, `app/tests/animacoes.spec.ts` |
| T-015 | Caverna: deslize a cada passo e parede em pedaços | `claude-sonnet-5-5` | medium | `app/components/cave/cave-view.tsx`, `app/hooks/use-cave-motion.ts`, `app/components/cave/wall-debris.tsx`, `app/globals.css`, `app/tests/animacoes.spec.ts` |

## Gestão de branches e commits

1. branch de trabalho `spec/be04-animacoes-boneco` criada do ponto atual (se ainda não existir)
2. cada faixa nasce dela como branch própria e roda no seu worktree — **1 tarefa = 1 commit** (`T-xxx feature: título`)
3. terminou a onda → merge `--no-ff` de cada faixa de volta, na ordem; conflito interrompe a faixa e pede resolução humana
4. faixa mesclada → worktree removido, branch apagada, tarefa marcada `[concluida]` no tasks.md
5. gate final na branch de trabalho: `onp-spec verify be04-animacoes-boneco` + `onp-spec audit --ci` — **exit 0 ou não está pronto**

## Como executar

### ▶ Execução — Claude Code headless

```bash
bash .spec/features/be04-animacoes-boneco/executar-tarefas.sh
```

Cada faixa roda `claude -p` com **janela de contexto limpa**, no seu worktree, com
`--model` e `--effort` já definidos por tarefa e permissões `acceptEdits`. Os prompts exatos estão
embutidos no script — quer rodar uma faixa na mão, é só copiá-los de lá.
Logs: `../onp-worktrees/your-magic-be04-animacoes-boneco-logs/`.

### 📣 Acompanhamento — tabela + resumo no chat (a cada 1 min)

O script roda em **background**: o agente AVISA o usuário antes de iniciar e,
enquanto roda, posta no chat a cada ~1 minuto a **tabela de andamento** (qual
tarefa está rodando, qual não está, o que concluiu/falhou) junto com o
**resumo geral de andamento** (escrito por IA; sem IA, o motor resume). Ao
final, o usuário recebe o resumo completo da execução. A qualquer momento:

```bash
onp-spec resumo be04-animacoes-boneco --tabela   # a tabela de andamento
onp-spec resumo be04-animacoes-boneco            # o resumo em texto
```

