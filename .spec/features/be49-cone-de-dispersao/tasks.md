# Tasks: Cone branco da dispersão na frente da arma

> feature: be49-cone-de-dispersao

## T-195 — Cone da dispersão na tela de quem segura a arma [pendente]

- Refs: US-159, AC-485, AC-486, AC-487
- Arquivos: app/lib/weapon-art.ts, app/lib/actor-pose.ts, app/lib/actor-scene.ts, app/game/spread.ts, app/game/projectile.ts, app/game/shop-catalog.ts, .spec/features/be48-custo-industrial-e-dispersao/spec.md, __tests__/game/be48-dispersao.test.ts, app/types/weapon.ts, app/game/vision.ts, app/lib/scope-view.ts, app/lib/spread-cone.ts, app/lib/cave-scene.ts, app/hooks/use-cave-renderer.ts, __tests__/lib/be49-cone-de-dispersao.test.ts
- Notas: a view traz `inaccuracy` no espaço da arma; o cone é desenhado no PixiJS, na camada de efeitos (como o laser da sniper).
