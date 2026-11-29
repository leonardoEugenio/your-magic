# Tasks: Golpe no bloco

> feature: be21-golpe-no-bloco

<!--
  Status: pendente | em-andamento | concluida
    (atalho: `onp-spec tarefa <feature> <T-xxx> <status>`)
  Ordem: T-091 usa o campo `hitAngle` que T-090 põe no SpriteState.
-->

## T-090 — Servidor: direção do golpe na view [pendente]
- Refs: US-071, AC-236
- Arquivos: app/types/cave.ts, app/game/cave.ts, app/game/melee.ts, app/game/vision.ts, __tests__/game/be21-golpe-no-bloco.test.ts
- Esforço: baixo

## T-091 — Boneco: o braço vai até o bloco a cada golpe [pendente]
- Refs: US-071, AC-237, AC-238
- Arquivos: app/components/cave/player-sprite.tsx, app/globals.css, __tests__/components/be21-mao-no-bloco.test.tsx
- Esforço: baixo

## T-093 — Ritmo: soco e Picareta no mesmo intervalo em bloco, Picareta com o dobro do dano [pendente]
- Refs: US-073, AC-241, AC-242, AC-070, AC-016, AC-013, AC-115, AC-141, AC-192, AC-193, AC-195, AC-196, AC-212
- Arquivos: app/game/melee.ts, app/game/cave.ts, app/types/cave.ts, app/game/shop.ts, __tests__/game/be21-ritmo-bloco.test.ts, __tests__/game/cave-punch-pace.test.ts, __tests__/game/cave-attack.test.ts, __tests__/game/cave-wall-health.test.ts, __tests__/game/shop.test.ts, __tests__/game/be17-espada-picareta.test.ts, __tests__/game/be19-regras.test.ts, __tests__/game/be19-blocos.test.ts
- Esforço: baixo

## T-092 — Destroços de todo material, com cor e poeira [pendente]
- Refs: US-072, AC-239, AC-240
- Arquivos: app/hooks/use-cave-motion.ts, app/components/cave/wall-debris.tsx, app/components/cave/camera-layer.tsx, app/components/cave/cave-grid.tsx, app/components/cave/cave-view.tsx, app/globals.css, __tests__/components/be21-destrocos.test.tsx
- Esforço: medio
