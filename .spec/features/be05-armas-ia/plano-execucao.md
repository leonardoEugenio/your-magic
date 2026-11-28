# Plano de execução — be05-armas-ia

> gerado por `onp-spec plano` em 2026-11-28 06:31 — NÃO edite à mão;
> mudou tasks.md ou a config? Regenere: `onp-spec plano be05-armas-ia --paralelizar T-017,T-018,T-019,T-021`

## Resumo — o que vai acontecer

- **7 tarefa(s) pendente(s)**: 4 em 4 faixa(s) paralela(s) + 3 sequencial(is)
- **seleção do usuário**: paralelizar só T-017, T-018, T-019, T-021 — as demais rodam uma após a outra, ao final
- **1 faixa = 1 worktree + 1 branch + 1 janela de contexto limpa** — faixas não compartilham nenhum arquivo entre si
- prefere outra seleção ou uma após a outra? Regenere com `onp-spec plano be05-armas-ia --paralelizar T-xxx,T-yyy` ou `--sequencial`
- tudo acontece na branch de trabalho `spec/be05-armas-ia`; levar para a main é decisão sua

### Avisos

- ⚠ T-016 está [em-andamento] — entrou no plano; se já houver trabalho local, commite antes de executar

## Faixas e ondas

### Onda 1 — faixa-1 ∥ faixa-2 ∥ faixa-3

#### faixa-1 — branch `spec/be05-armas-ia-faixa-1` — worktree `../onp-worktrees/your-magic-be05-be05-armas-ia-faixa-1`

| tarefa | título | modelo | esforço | arquivos |
|---|---|---|---|---|
| T-017 | Regras da arma: ajustar aos limites e piso de preço | `claude-sonnet-5-5` | medium | `app/game/weapon.ts`, `__tests__/game/weapon.test.ts` |

#### faixa-2 — branch `spec/be05-armas-ia-faixa-2` — worktree `../onp-worktrees/your-magic-be05-be05-armas-ia-faixa-2`

| tarefa | título | modelo | esforço | arquivos |
|---|---|---|---|---|
| T-018 | Regras da caverna: arma na barra, construção, alcance e intervalo | `claude-sonnet-5-5` | high | `app/game/cave.ts`, `app/game/vision.ts`, `__tests__/game/cave-forge.test.ts`, `__tests__/game/cave.test.ts`, `__tests__/game/vision.test.ts` |

#### faixa-3 — branch `spec/be05-armas-ia-faixa-3` — worktree `../onp-worktrees/your-magic-be05-be05-armas-ia-faixa-3`

| tarefa | título | modelo | esforço | arquivos |
|---|---|---|---|---|
| T-019 | Gerador de armas: Gemini e gerador falso | `claude-sonnet-5-5` | medium | `app/services/weapon-generator.ts`, `__tests__/services/weapon-generator.test.ts`, `.env.example`, `.env.test` |

### Onda 2 — faixa-4

#### faixa-4 — branch `spec/be05-armas-ia-faixa-4` — worktree `../onp-worktrees/your-magic-be05-be05-armas-ia-faixa-4`

| tarefa | título | modelo | esforço | arquivos |
|---|---|---|---|---|
| T-021 | Tela: forja, barra com progresso e detalhes, mão e brilho roxo | `claude-sonnet-5-5` | high | `app/components/cave/weapon-forge.tsx`, `app/components/cave/weapon-bar.tsx`, `app/components/cave/player-sprite.tsx`, `app/components/cave/cave-hud.tsx`, `app/components/cave/cave-view.tsx`, `app/hooks/use-room.ts`, `app/hooks/use-move-keys.ts`, `app/globals.css`, `__tests__/components/weapon-bar.test.tsx`, `__tests__/components/player-sprite.test.tsx` |

## Tarefas sequenciais (após as ondas, na árvore principal)

| tarefa | título | modelo | esforço | por que sequencial |
|---|---|---|---|---|
| T-016 | Contrato: campos da arma, tipos e mensagens | `claude-sonnet-5-5` | high | fora da seleção do usuário |
| T-020 | Servidor: pedido de arma pelo WebSocket | `claude-sonnet-5-5` | medium | fora da seleção do usuário |
| T-022 | E2E da forja e textos de pontos de matéria | `claude-sonnet-5-5` | medium | fora da seleção do usuário |

## Gestão de branches e commits

1. branch de trabalho `spec/be05-armas-ia` criada do ponto atual (se ainda não existir)
2. cada faixa nasce dela como branch própria e roda no seu worktree — **1 tarefa = 1 commit** (`T-xxx feature: título`)
3. terminou a onda → merge `--no-ff` de cada faixa de volta, na ordem; conflito interrompe a faixa e pede resolução humana
4. faixa mesclada → worktree removido, branch apagada, tarefa marcada `[concluida]` no tasks.md
5. gate final na branch de trabalho: `onp-spec verify be05-armas-ia` + `onp-spec audit --ci` — **exit 0 ou não está pronto**

## Como executar

### ▶ Execução — Claude Code headless

```bash
bash .spec/features/be05-armas-ia/executar-tarefas.sh
```

Cada faixa roda `claude -p` com **janela de contexto limpa**, no seu worktree, com
`--model` e `--effort` já definidos por tarefa e permissões `acceptEdits`. Os prompts exatos estão
embutidos no script — quer rodar uma faixa na mão, é só copiá-los de lá.
Logs: `../onp-worktrees/your-magic-be05-be05-armas-ia-logs/`.

### 📣 Acompanhamento — tabela + resumo no chat (a cada 1 min)

O script roda em **background**: o agente AVISA o usuário antes de iniciar e,
enquanto roda, posta no chat a cada ~1 minuto a **tabela de andamento** (qual
tarefa está rodando, qual não está, o que concluiu/falhou) junto com o
**resumo geral de andamento** (escrito por IA; sem IA, o motor resume). Ao
final, o usuário recebe o resumo completo da execução. A qualquer momento:

```bash
onp-spec resumo be05-armas-ia --tabela   # a tabela de andamento
onp-spec resumo be05-armas-ia            # o resumo em texto
```

