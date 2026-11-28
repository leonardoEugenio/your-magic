# Tasks: Ritmo do soco

> feature: be07-ritmo-do-soco

<!--
  Status: pendente | em-andamento | concluida
    (atalho: `onp-spec tarefa <feature> <T-xxx> <status>`)
-->

## T-027 — Soco com intervalo de 200 ms [concluida]
- Refs: US-022, AC-016, AC-037, AC-065, AC-070, AC-071, AC-072
- Arquivos: app/lib/weapon-fields.ts, __tests__/game/cave-punch-pace.test.ts, __tests__/game/cave-attack.test.ts, __tests__/game/cave-auto-hit.test.ts
- Esforço: baixo
- Notas: O valor do soco em `cooldown` vai de 100 para 200. Atualiza os
  testes de be02 AC-016, be03 AC-037 e be06 AC-065 para os novos tempos.
