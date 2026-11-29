# Tasks: Be27 rachaduras bloco escuro

> feature: be27-rachaduras-bloco-escuro

## T-112 — Quatro sprites de rachadura do bloco escuro na folha da caverna [concluida]
- Refs: US-087, AC-280
- Arquivos: .claude/skills/pixel-art/arte/tiles/caverna.mjs, public/sprites/tiles/caverna.png, public/sprites/tiles/caverna.json, .claude/skills/pixel-art/prontos/tiles/caverna.png, .claude/skills/pixel-art/prontos/tiles/caverna.json, __tests__/features/be27-rachaduras-bloco-escuro.test.ts
- Notas: cada estágio é o anterior mais um trecho de rachadura; fundo transparente (sobreposição, como `parede-rachada`).

## T-113 — Estágio da rachadura na view e no pintor do mapa [concluida]
- Refs: US-087, AC-279, AC-281, AC-282
- Arquivos: app/game/blocks.ts, app/game/vision.ts, app/types/cave.ts, app/lib/tile-art.ts, app/lib/tile-knowledge.ts, app/lib/tile-sprites.ts, app/lib/map-chunks.ts, app/components/cave/cave-grid.tsx, __tests__/game/vision-cracks.test.ts, __tests__/features/be27-rachaduras-bloco-escuro.test.ts
- Notas: o servidor manda `stage` (1–4) em cada rachadura; o cliente escolhe `escuro-rachado-<stage>` para o bloco escuro e `parede-rachada` para a parede roxa.
