# Tasks: Veias de minério industrial

> feature: be50-veias-industriais

## T-196 — Minério industrial cresce em veias no gerador do mapa [concluida]
- Refs: US-160, US-161, AC-488, AC-489, AC-490, AC-491, AC-492, AC-493
- Arquivos: app/game/map.ts, app/game/ore-veins.ts, __tests__/game/be50-veias-industriais.test.ts, __tests__/game/be19-gerador.test.ts, .spec/features/be19-mapa-zonas/spec.md
- Notas: O minério sai de `map.ts` para `ore-veins.ts` (map.ts já passava do limite de linhas). `veinChance(geração)` e `growVein(map, início, random)` exportados para teste; `scatterOre` sorteia o começo da veia e chama `growVein`. ORE_RATIO dá ~2,9% de minério na base e ~5,9% no meio (pedido do usuário); os tetos do AC-215 do be19 sobem para 4% e 8%. Na base a chance inicial da veia é 7,5% (VEIN_START_CHANCE por zona).
