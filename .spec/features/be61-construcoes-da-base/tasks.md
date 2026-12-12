# Tasks: Be61 construções da base

> feature: be61-construcoes-da-base

LEIA ANTES `design.md` desta pasta: contratos entre as faixas, nomes e como testar (vale acima do prompt).
Os arquivos listados são o principal; ajuste também o que o `design.md` atribui à sua tarefa.

## T-212 — Espantalho só fora da produção [concluida]
- Refs: US-183, AC-566
- Arquivos: app/game/dummy.ts, __tests__/game/be61-espantalho-producao.test.ts

## T-213 — Arte: armazém quebrado, estação quebrada e círculo de cura [concluida]
- Refs: AC-557, AC-562, AC-567
- Arquivos: .claude/skills/pixel-art/arte/construcoes/base-do-time.mjs, public/sprites/construcoes, .claude/skills/pixel-art/arte/efeitos/estacao-cura.mjs, public/sprites/efeitos/estacao-cura.png, public/sprites/efeitos/estacao-cura.json, __tests__/lib/be61-arte.test.ts, .claude/skills/pixel-art/arte/tiles/caverna.mjs, public/sprites/tiles/caverna.png, public/sprites/tiles/caverna.json, public/sprites/efeitos/area-cura.png, public/sprites/efeitos/area-cura.json, app/lib/tile-sprites.ts

## T-214 — Motor: armazém quebrado e conserto com F, fora da loja [concluida]
- Refs: US-181, AC-557, AC-558, AC-559, AC-560
- Arquivos: app/game/base-buildings.ts, app/game/structures.ts, app/game/warehouse.ts, app/game/house.ts, app/game/vision.ts, app/game/shop.ts, app/game/shop-catalog.ts, app/types, app/services, app/lib/room-messages.ts, app/types/base-building.ts, app/game/spawn.ts, app/lib/self-prediction.ts, app/lib/aim-laser.ts, __tests__/game/be61-armazem.test.ts

## T-215 — Motor: estação de cura [concluida]
- Refs: US-182, AC-561, AC-563, AC-564
- Arquivos: app/game/base-buildings.ts, app/game/healing-station.ts, app/game/health.ts, app/game/step-cave.ts, __tests__/game/be61-estacao-cura.test.ts

## T-216 — Tela: balões, F, círculo, +N, textos, manual e tutorial [concluida]
- Refs: AC-558, AC-561, AC-562, AC-565
- Arquivos: app/components, app/lib, app/hooks, app/page.tsx, app/components/cave/repair-hint.tsx, app/lib/station-scene.ts, __tests__/components/be61-tela.test.tsx, __tests__/helpers/fake-pixi.ts
