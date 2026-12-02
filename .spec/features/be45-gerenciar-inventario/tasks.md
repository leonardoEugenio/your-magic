# Tasks: Gerenciar o inventário (vender e jogar fora)

> feature: be45-gerenciar-inventario

## T-186 — Servidor: vender e jogar fora um espaço do inventário [pendente]

- Refs: US-150, US-151, AC-457, AC-458, AC-459, AC-462, AC-463
- Arquivos: app/types/weapon.ts, app/types/shop.ts, app/types/cave.ts, app/game/shop.ts, app/game/inventory.ts, app/game/ground-items.ts, app/game/vision.ts, app/lib/room-messages.ts, app/services/cave-session.ts, app/services/game-messages.ts, __tests__/game/be45-vender-jogar-fora.test.ts
- Modelo: opus
- Esforço: medio
- Notas: o espaço guarda `shopId` (de que item da loja veio) ao comprar; `sellItem` em shop.ts (perto da própria loja, metade do preço, só com `shopId`); `discardItem` em ground-items.ts reaproveita o largar do G para qualquer espaço. Mensagens `sellItem` e `discardItem` com o espaço validado pelo Zod. A view leva `sellValue` em cada espaço vendável e `canSell` perto da loja. Sem rota HTTP (é WebSocket): nada a mudar no Scalar.

## T-187 — Tela: áreas "Vender" e "Jogar fora" embaixo do inventário [pendente]

- Refs: US-150, US-151, AC-460, AC-461, AC-464, AC-465
- Arquivos: app/hooks/use-item-drag.ts, app/components/cave/inventory-screen.tsx, app/components/cave/item-drop-zones.tsx, app/components/cave/hud-icons.tsx, app/page.tsx, __tests__/components/be45-areas-inventario.test.tsx
- Modelo: opus
- Esforço: medio
- Notas: depois da T-186 (usa `sellValue`, `canSell` e as mensagens). O arrasto reconhece também as áreas (`data-item-zone`) além dos espaços.
