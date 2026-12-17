# Tasks: Saque da lápide

> feature: be54-saque-lapide

## T-202 — Lápide e saque no motor e no servidor [concluida]
- Refs: US-171, US-172, AC-513, AC-514, AC-515, AC-516, AC-517, AC-518, AC-519, AC-520, AC-521, AC-203, AC-359, AC-361
- Arquivos: app/game/grave.ts, app/game/health.ts, app/game/cave.ts, app/game/vision.ts, app/types/cave.ts, app/services/cave-session.ts, app/services/game-messages.ts, app/lib/room-messages.ts, __tests__/game/be54-saque-lapide.test.ts, __tests__/game/be37-armaduras.test.ts, __tests__/game/be17-c4-empurrao.test.ts, __tests__/game/be31-c4-fantasma-limite-chao.test.ts, app/game/inventory.ts, .spec/features/be17-balanceamento-armas/spec.md, .spec/features/be37-armaduras-de-pedra/spec.md, .spec/features/be16-vida-e-combate/spec.md
- Notas: `cave.graves` guarda as lápides (itens, materiais, quando caiu). `damagePlayer` cria a lápide ao morrer; `stepGraves` apaga as de mais de 1 minuto e acompanha o saque de 3 s (`player.looting`). Mensagem nova `lootItem { graveId, from, to }` validada no Zod. A tecla F (`interact`) começa o saque.

## T-203 — Tela: balão, painel da lápide no inventário e desenho da lápide [concluida]
- Refs: AC-516, AC-517, AC-518, AC-520, AC-521
- Arquivos: app/components/cave/help-hints.tsx, app/components/cave/loot-hint.tsx, app/components/cave/graves.tsx, app/components/cave/grave-panel.tsx, app/components/cave/inventory-screen.tsx, app/components/cave/inventory-slot.tsx, app/components/cave/camera-layer.tsx, app/lib/f-key.ts, app/page.tsx, __tests__/components/be54-saque-lapide.test.tsx, __tests__/components/be45-areas-inventario.test.tsx
- Notas: o balão usa `HelpBalloon`. O painel da lápide entra no inventário (como o armazém) e o arrasto reaproveita `useItemDrag`: soltar um item da lápide num espaço próprio manda `lootItem`. Terminado o saque, o inventário abre sozinho.
