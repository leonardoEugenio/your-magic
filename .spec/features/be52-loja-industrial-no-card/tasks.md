# Tasks: Preços da loja e da construção, e o industrial no card da loja

> feature: be52-loja-industrial-no-card

## T-200 — Preços novos, industrial no card da loja e C4 contra o muro [pendente]

- Refs: US-166, US-167, US-168, US-169, AC-504, AC-505, AC-506, AC-507, AC-508
- Arquivos: app/game/shop-catalog.ts, app/types/structure.ts, app/components/cave/shop-grid.tsx, __tests__/game/be52-precos.test.ts, __tests__/components/be52-card-loja.test.tsx, __tests__/game/be48-custo-industrial.test.ts, .spec/features/be48-custo-industrial-e-dispersao/spec.md, __tests__/game/be45-vender-jogar-fora.test.ts, app/game/charge.ts, __tests__/game/be32-c4-quebra-casa-recarga.test.ts, .spec/features/be32-c4-quebra-casa-recarga/spec.md
- Notas: Espada e Machado perdem o `industrialPrice`; Espada 8 → 12; Muro 2 → 5; Portão 4 → 10. O card da grade mostra o industrial ao lado da matéria quando o item pede. O AC-481 do be48 passa a citar só Pistola, Shotgun e Sniper. C4: cada explosão tira o dobro (C4_WALL_FACTOR em charge.ts) de UM muro só, o mais perto a até 1 bloco, que cai; os outros levam o dano normal (metade); o AC-326 do be32 passa a falar só da porta.
