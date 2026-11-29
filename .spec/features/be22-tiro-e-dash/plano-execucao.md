# Plano de execução — be22-tiro-e-dash

> gerado por `onp-spec plano` em 2026-11-29 15:03 — NÃO edite à mão;
> mudou tasks.md ou a config? Regenere: `onp-spec plano be22-tiro-e-dash --sequencial`

## Resumo — o que vai acontecer

- **modo SEQUENCIAL (escolha do usuário)**: 7 tarefa(s) pendente(s), UMA APÓS A OUTRA, na árvore principal
- sem worktrees e sem paralelismo — cada tarefa roda numa janela de contexto limpa, na ordem do tasks.md
- tudo acontece na branch de trabalho `spec/be22-tiro-e-dash`; levar para a main é decisão sua

## Ordem de execução (uma tarefa após a outra)

| tarefa | título | modelo | esforço |
|---|---|---|---|
| T-094 | Motor: projétil com velocidade e largura | `claude-sonnet-5-5` | medium |
| T-095 | Arte: flecha e bala em pixel art | `claude-sonnet-5-5` | medium |
| T-096 | Motor: dash com duração que fere o caminho todo | `claude-sonnet-5-5` | high |
| T-097 | Arte: dash como raio reto com partículas | `claude-sonnet-5-5` | medium |
| T-098 | O próprio tiro por cima da sombra | `claude-sonnet-5-5` | medium |
| T-099 | Som de acerto do tiro | `claude-sonnet-5-5` | low |
| T-100 | Tela tremendo e cantos vermelhos ao levar dano | `claude-sonnet-5-5` | low |

## Gestão de branches e commits

1. branch de trabalho `spec/be22-tiro-e-dash` criada do ponto atual (se ainda não existir)
2. as tarefas rodam nela mesma, na ordem — **1 tarefa = 1 commit** (`T-xxx feature: título`), marcada `[concluida]` só com trabalho feito
3. gate final na branch de trabalho: `onp-spec verify be22-tiro-e-dash` + `onp-spec audit --ci` — **exit 0 ou não está pronto**

## Como executar

### ▶ Execução — Claude Code headless

```bash
bash .spec/features/be22-tiro-e-dash/executar-tarefas.sh
```

Cada tarefa roda `claude -p` com **janela de contexto limpa**, na árvore principal,
uma após a outra, com `--model` e `--effort` já definidos por tarefa e permissões `acceptEdits`.
Os prompts exatos estão embutidos no script.
Logs: `../onp-worktrees/your-magic-be22-tiro-e-dash-logs/`.

### 📣 Acompanhamento — tabela + resumo no chat (a cada 1 min)

O script roda em **background**: o agente AVISA o usuário antes de iniciar e,
enquanto roda, posta no chat a cada ~1 minuto a **tabela de andamento** (qual
tarefa está rodando, qual não está, o que concluiu/falhou) junto com o
**resumo geral de andamento** (escrito por IA; sem IA, o motor resume). Ao
final, o usuário recebe o resumo completo da execução. A qualquer momento:

```bash
onp-spec resumo be22-tiro-e-dash --tabela   # a tabela de andamento
onp-spec resumo be22-tiro-e-dash            # o resumo em texto
```

