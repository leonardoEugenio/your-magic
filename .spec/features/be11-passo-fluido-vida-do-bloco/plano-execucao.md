# Plano de execução — be11-passo-fluido-vida-do-bloco

> gerado por `onp-spec plano` em 2026-11-28 14:09 — NÃO edite à mão;
> mudou tasks.md ou a config? Regenere: `onp-spec plano be11-passo-fluido-vida-do-bloco --sequencial`

## Resumo — o que vai acontecer

- **modo SEQUENCIAL (escolha do usuário)**: 3 tarefa(s) pendente(s), UMA APÓS A OUTRA, na árvore principal
- sem worktrees e sem paralelismo — cada tarefa roda numa janela de contexto limpa, na ordem do tasks.md
- tudo acontece na branch de trabalho `spec/be11-passo-fluido-vida-do-bloco`; levar para a main é decisão sua

## Ordem de execução (uma tarefa após a outra)

| tarefa | título | modelo | esforço |
|---|---|---|---|
| T-045 | Passo com tolerância de 20 ms | `claude-sonnet-5-5` | low |
| T-046 | Parede com 2 de vida; soco volta a 100 ms | `claude-sonnet-5-5` | medium |
| T-047 | Parede rachada na view e na tela | `claude-sonnet-5-5` | low |

## Gestão de branches e commits

1. branch de trabalho `spec/be11-passo-fluido-vida-do-bloco` criada do ponto atual (se ainda não existir)
2. as tarefas rodam nela mesma, na ordem — **1 tarefa = 1 commit** (`T-xxx feature: título`), marcada `[concluida]` só com trabalho feito
3. gate final na branch de trabalho: `onp-spec verify be11-passo-fluido-vida-do-bloco` + `onp-spec audit --ci` — **exit 0 ou não está pronto**

## Como executar

### ▶ Execução — Claude Code headless

```bash
bash .spec/features/be11-passo-fluido-vida-do-bloco/executar-tarefas.sh
```

Cada tarefa roda `claude -p` com **janela de contexto limpa**, na árvore principal,
uma após a outra, com `--model` e `--effort` já definidos por tarefa e permissões `acceptEdits`.
Os prompts exatos estão embutidos no script.
Logs: `../onp-worktrees/your-magic-be11-passo-fluido-vida-do-bloco-logs/`.

### 📣 Acompanhamento — tabela + resumo no chat (a cada 1 min)

O script roda em **background**: o agente AVISA o usuário antes de iniciar e,
enquanto roda, posta no chat a cada ~1 minuto a **tabela de andamento** (qual
tarefa está rodando, qual não está, o que concluiu/falhou) junto com o
**resumo geral de andamento** (escrito por IA; sem IA, o motor resume). Ao
final, o usuário recebe o resumo completo da execução. A qualquer momento:

```bash
onp-spec resumo be11-passo-fluido-vida-do-bloco --tabela   # a tabela de andamento
onp-spec resumo be11-passo-fluido-vida-do-bloco            # o resumo em texto
```

