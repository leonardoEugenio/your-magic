# Plano de execução — be39-torreta

> gerado por `onp-spec plano` em 2026-12-01 02:40 — NÃO edite à mão;
> mudou tasks.md ou a config? Regenere: `onp-spec plano be39-torreta --paralelizar T-160,T-162`

## Resumo — o que vai acontecer

- **4 tarefa(s) pendente(s)**: 2 em 2 faixa(s) paralela(s) + 2 sequencial(is)
- **seleção do usuário**: paralelizar só T-160, T-162 — as demais rodam uma após a outra, ao final
- **1 faixa = 1 worktree + 1 branch + 1 janela de contexto limpa** — faixas não compartilham nenhum arquivo entre si
- prefere outra seleção ou uma após a outra? Regenere com `onp-spec plano be39-torreta --paralelizar T-xxx,T-yyy` ou `--sequencial`
- tudo acontece na branch de trabalho `spec/be39-torreta`; levar para a main é decisão sua

## Faixas e ondas

### Onda 1 — faixa-1 ∥ faixa-2

#### faixa-1 — branch `spec/be39-torreta-faixa-1` — worktree `../onp-worktrees/your-magic-be39-torreta-be39-torreta-faixa-1`

| tarefa | título | modelo | esforço | arquivos |
|---|---|---|---|---|
| T-160 | Sons da torreta: tiro único de metralhadora e recarga | `claude-sonnet-5-5` | medium | `public/sounds`, `app/lib/sound-catalog.ts`, `app/types/sound.ts`, `.claude/skills/gerar-audio/efeitos.json`, `.claude/skills/gerar-audio/biblioteca`, `.claude/skills/gerar-audio/prontos`, `__tests__/lib/be39-sons-torreta.test.ts` |

#### faixa-2 — branch `spec/be39-torreta-faixa-2` — worktree `../onp-worktrees/your-magic-be39-torreta-be39-torreta-faixa-2`

| tarefa | título | modelo | esforço | arquivos |
|---|---|---|---|---|
| T-162 | Arte da torreta: base por time, cano e ícone | `claude-sonnet-5-5` | medium | `.claude/skills/pixel-art/arte/construcoes/torreta.mjs`, `.claude/skills/pixel-art/arte/itens/itens.mjs`, `public/sprites/construcoes`, `public/sprites/itens`, `.claude/skills/pixel-art/prontos`, `.claude/skills/pixel-art/previa`, `__tests__/lib/be39-torreta-arte.test.ts` |

## Tarefas sequenciais (após as ondas, na árvore principal)

| tarefa | título | modelo | esforço | por que sequencial |
|---|---|---|---|---|
| T-161 | Regras da torreta no motor, na loja e na tecla F | `claude-sonnet-5-5` | high | fora da seleção do usuário |
| T-163 | Torreta na tela: base, cano girando, bala e convite de recarga | `claude-sonnet-5-5` | medium | fora da seleção do usuário |

## Gestão de branches e commits

1. branch de trabalho `spec/be39-torreta` criada do ponto atual (se ainda não existir)
2. cada faixa nasce dela como branch própria e roda no seu worktree — **1 tarefa = 1 commit** (`T-xxx feature: título`)
3. terminou a onda → merge `--no-ff` de cada faixa de volta, na ordem; conflito interrompe a faixa e pede resolução humana
4. faixa mesclada → worktree removido, branch apagada, tarefa marcada `[concluida]` no tasks.md
5. gate final na branch de trabalho: `onp-spec verify be39-torreta` + `onp-spec audit --ci` — **exit 0 ou não está pronto**

## Como executar

### ▶ Execução — Claude Code headless

```bash
bash .spec/features/be39-torreta/executar-tarefas.sh
```

Cada faixa roda `claude -p` com **janela de contexto limpa**, no seu worktree, com
`--model` e `--effort` já definidos por tarefa e permissões `acceptEdits`. Os prompts exatos estão
embutidos no script — quer rodar uma faixa na mão, é só copiá-los de lá.
Logs: `../onp-worktrees/your-magic-be39-torreta-be39-torreta-logs/`.

### 📣 Acompanhamento — tabela + resumo no chat (a cada 1 min)

O script roda em **background**: o agente AVISA o usuário antes de iniciar e,
enquanto roda, posta no chat a cada ~1 minuto a **tabela de andamento** (qual
tarefa está rodando, qual não está, o que concluiu/falhou) junto com o
**resumo geral de andamento** (escrito por IA; sem IA, o motor resume). Ao
final, o usuário recebe o resumo completo da execução. A qualquer momento:

```bash
onp-spec resumo be39-torreta --tabela   # a tabela de andamento
onp-spec resumo be39-torreta            # o resumo em texto
```

