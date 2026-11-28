# Plano de execução — be15-canvas-fluido

> gerado por `onp-spec plano` em 2026-11-28 18:53 — NÃO edite à mão;
> mudou tasks.md ou a config? Regenere: `onp-spec plano be15-canvas-fluido --sequencial`

## Resumo — o que vai acontecer

- **modo SEQUENCIAL (escolha do usuário)**: 8 tarefa(s) pendente(s), UMA APÓS A OUTRA, na árvore principal
- sem worktrees e sem paralelismo — cada tarefa roda numa janela de contexto limpa, na ordem do tasks.md
- tudo acontece na branch de trabalho `spec/be15-canvas-fluido`; levar para a main é decisão sua

## Ordem de execução (uma tarefa após a outra)

| tarefa | título | modelo | esforço |
|---|---|---|---|
| T-058 | Teclas seguradas não se perdem ao redesenhar | `claude-sonnet-5-5` | low |
| T-059 | Mira vai ao servidor e chega aos outros, sem mudar mecânica | `claude-sonnet-5-5` | medium |
| T-060 | Rosto do boneco segue a mira | `claude-sonnet-5-5` | low |
| T-061 | Arte dos blocos em dados puros para o canvas | `claude-sonnet-5-5` | high |
| T-062 | Movimento em velocidade constante | `claude-sonnet-5-5` | medium |
| T-063 | Imagem do mapa com repintura só do que mudou | `claude-sonnet-5-5` | medium |
| T-064 | Caverna desenhada em canvas com laço de quadros | `claude-sonnet-5-5` | high |
| T-065 | Testes antigos que olhavam o SVG dos blocos passam a olhar o canvas | `claude-sonnet-5-5` | high |

## Gestão de branches e commits

1. branch de trabalho `spec/be15-canvas-fluido` criada do ponto atual (se ainda não existir)
2. as tarefas rodam nela mesma, na ordem — **1 tarefa = 1 commit** (`T-xxx feature: título`), marcada `[concluida]` só com trabalho feito
3. gate final na branch de trabalho: `onp-spec verify be15-canvas-fluido` + `onp-spec audit --ci` — **exit 0 ou não está pronto**

## Como executar

### ▶ Execução — Claude Code headless

```bash
bash .spec/features/be15-canvas-fluido/executar-tarefas.sh
```

Cada tarefa roda `claude -p` com **janela de contexto limpa**, na árvore principal,
uma após a outra, com `--model` e `--effort` já definidos por tarefa e permissões `acceptEdits`.
Os prompts exatos estão embutidos no script.
Logs: `../onp-worktrees/your-magicc-be15-canvas-fluido-logs/`.

### 📣 Acompanhamento — tabela + resumo no chat (a cada 1 min)

O script roda em **background**: o agente AVISA o usuário antes de iniciar e,
enquanto roda, posta no chat a cada ~1 minuto a **tabela de andamento** (qual
tarefa está rodando, qual não está, o que concluiu/falhou) junto com o
**resumo geral de andamento** (escrito por IA; sem IA, o motor resume). Ao
final, o usuário recebe o resumo completo da execução. A qualquer momento:

```bash
onp-spec resumo be15-canvas-fluido --tabela   # a tabela de andamento
onp-spec resumo be15-canvas-fluido            # o resumo em texto
```

