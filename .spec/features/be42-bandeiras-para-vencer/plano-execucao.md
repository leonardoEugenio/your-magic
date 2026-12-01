# Plano de execução — be42-bandeiras-para-vencer

> gerado por `onp-spec plano` em 2026-12-01 20:26 — NÃO edite à mão;
> mudou tasks.md ou a config? Regenere: `onp-spec plano be42-bandeiras-para-vencer --sequencial`

## Resumo — o que vai acontecer

- **modo SEQUENCIAL (escolha do usuário)**: 3 tarefa(s) pendente(s), UMA APÓS A OUTRA, na árvore principal
- sem worktrees e sem paralelismo — cada tarefa roda numa janela de contexto limpa, na ordem do tasks.md
- tudo acontece na branch de trabalho `spec/be42-bandeiras-para-vencer`; levar para a main é decisão sua

## Ordem de execução (uma tarefa após a outra)

| tarefa | título | modelo | esforço |
|---|---|---|---|
| T-169 | Sala guarda a meta de bandeiras e o lobby mostra | `claude-sonnet-5-5` | medium |
| T-170 | Cartão "Criar sala" com a escolha de bandeiras | `claude-sonnet-5-5` | medium |
| T-171 | Captura vale ponto; partida acaba na meta; placar na tela | `claude-sonnet-5-5` | medium |

## Gestão de branches e commits

1. branch de trabalho `spec/be42-bandeiras-para-vencer` criada do ponto atual (se ainda não existir)
2. as tarefas rodam nela mesma, na ordem — **1 tarefa = 1 commit** (`T-xxx feature: título`), marcada `[concluida]` só com trabalho feito
3. gate final na branch de trabalho: `onp-spec verify be42-bandeiras-para-vencer` + `onp-spec audit --ci` — **exit 0 ou não está pronto**

## Como executar

### ▶ Execução — Claude Code headless

```bash
bash .spec/features/be42-bandeiras-para-vencer/executar-tarefas.sh
```

Cada tarefa roda `claude -p` com **janela de contexto limpa**, na árvore principal,
uma após a outra, com `--model` e `--effort` já definidos por tarefa e permissões `acceptEdits`.
Os prompts exatos estão embutidos no script.
Logs: `../onp-worktrees/your-magic-be42-bandeiras-para-vencer-logs/`.

### 📣 Acompanhamento — tabela + resumo no chat (a cada 1 min)

O script roda em **background**: o agente AVISA o usuário antes de iniciar e,
enquanto roda, posta no chat a cada ~1 minuto a **tabela de andamento** (qual
tarefa está rodando, qual não está, o que concluiu/falhou) junto com o
**resumo geral de andamento** (escrito por IA; sem IA, o motor resume). Ao
final, o usuário recebe o resumo completo da execução. A qualquer momento:

```bash
onp-spec resumo be42-bandeiras-para-vencer --tabela   # a tabela de andamento
onp-spec resumo be42-bandeiras-para-vencer            # o resumo em texto
```

