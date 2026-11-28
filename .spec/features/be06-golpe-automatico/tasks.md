# Tasks: Golpe automático corpo a corpo e teclas seguradas

> feature: be06-golpe-automatico

<!--
  Status: pendente | em-andamento | concluida
    (atalho: `onp-spec tarefa <feature> <T-xxx> <status>`)
  Implementar a partir de spec/be05-armas-ia (contrato de armas da be05:
  `weapon.weapon_type`, `weapon.cooldown`, `isReady(slot)`, `gainMatter`).
-->

## T-023 — Regra: andar contra parede com arma corpo a corpo quebra [concluida]
- Refs: US-020, AC-025, AC-064, AC-065, AC-066
- Arquivos: app/game/cave.ts, app/game/melee.ts, __tests__/game/cave-auto-hit.test.ts, __tests__/game/cave.test.ts
- Esforço: medio
- Notas: Em `move()`, alvo `#` com arma pronta do tipo corpo a corpo e
  `now - lastPunchAt >= 2 × weapon.cooldown` → quebra, `gainMatter`,
  `punches += 1`, resultado "punched" (a sessão já reenvia as views a cada `move`). O teste de
  be03 AC-025 passa a usar um espaço vazio da barra.

## T-024 — Teclas seguradas: andar e bater ao mesmo tempo [concluida]
- Refs: US-020, US-021, AC-064, AC-067, AC-068
- Arquivos: app/hooks/use-move-keys.ts, app/components/cave/player-sprite.tsx, app/tests/golpe-automatico.spec.ts, app/tests/controles.spec.ts, app/tests/caverna.spec.ts, app/tests/animacoes.spec.ts, app/tests/animacoes-caverna.spec.ts
- Esforço: medio
- Notas: Guarda as teclas seguradas (keydown/keyup, e solta tudo ao perder o
  foco da janela) e, a cada 50 ms, envia `move` da última direção segurada e
  `attack` se Espaço estiver segurado. Mantém "ignorar teclas em campo de
  texto" da be05. Atualiza o E2E de be03 AC-025 para um espaço vazio.
