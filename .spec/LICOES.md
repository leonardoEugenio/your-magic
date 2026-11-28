# LIÇÕES — mantido pelo motor (`onp-spec licoes`)

> Não edite à mão: qualquer escrita do motor sobrescreve este arquivo.
> Estado canônico em `.spec/licoes.json`; mutação só via `onp-spec licoes`.

## Confirmadas — carregue no Especificar/Projetar

Corroboradas em múltiplas features. Aplique como guia.

_nenhuma_

## Candidatas — em observação, NÃO aplicar ainda

Vistas em uma feature só. Registradas, não confiadas.

### L-001 — E2E sempre sobem um servidor próprio e isolado (porta e distDir separados); nunca reaproveitar um dev server já aberto, que pode estar com server.ts antigo
- sinal: `VERIFY_FALHOU` · recorrência: 1 feature(s) · escopo: `e2e` · penalidades: 0
- features: be03-controles-armas-boneco
- última evidência: AC-025 (be03-controles-armas-boneco, 2026-11-28T06:11:25.592Z)

### L-002 — Em faixas paralelas, tarefa cujos testes dependem do código de outra faixa só é considerada pronta depois do verify na branch de trabalho, já com todas as faixas mescladas
- sinal: `TASK_CONCLUIDA_SEM_PROVA` · recorrência: 1 feature(s) · penalidades: 0
- features: be03-controles-armas-boneco
- última evidência: T-012 (be03-controles-armas-boneco, 2026-11-28T06:11:25.691Z)

## Quarentena — aplicadas e falharam, ignorar

A falha recorreu mesmo com a lição aplicada. Revisão é do usuário.

_nenhuma_
