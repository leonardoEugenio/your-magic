# Tasks: Gerenciar o inventário (vender e jogar fora)

> feature: be45-gerenciar-inventario

## T-186 — Servidor: vender e jogar fora um espaço do inventário [pendente]

- Refs: US-150, US-151, AC-457, AC-458, AC-459, AC-462, AC-463
- Arquivos: app/types/weapon.ts, app/types/shop.ts, app/types/cave.ts, app/game/shop.ts, app/game/inventory.ts, app/game/ground-items.ts, app/game/vision.ts, app/lib/room-messages.ts, app/services/cave-session.ts, app/services/game-messages.ts, __tests__/game/be45-vender-jogar-fora.test.ts
- Modelo: opus
- Esforço: medio
- Notas: o espaço guarda `shopId` (de que item da loja veio) ao comprar; `sellItem` em shop.ts (perto da própria loja, metade do preço, só com `shopId`); `discardItem` em ground-items.ts reaproveita o largar do G para qualquer espaço. Mensagens `sellItem` e `discardItem` com o espaço validado pelo Zod. A view leva `sellValue` em cada espaço vendável e `canSell` perto da loja. Sem rota HTTP (é WebSocket): nada a mudar no Scalar. CONTRATO JÁ COMMITADO (não mude a forma): `WeaponSlot.shopId?: ShopItemId`, `SlotView.sellValue?: SellValue` ({ matter, industrial }), `PlayerView.canSell?: boolean`, mensagens `{ type: "sellItem", from: ItemRef }` e `{ type: "discardItem", from: ItemRef }` já no clientMessageSchema. Falta: códigos de erro VENDA_LONGE ("Só dá para vender na loja da sua casa (chegue perto dela)") e NAO_VENDE ("Arma criada pela IA não pode ser vendida: jogue fora") em room-messages.ts, preencher shopId em buyItem/buyArmor, a regra, a sessão, o roteamento e a view. NÃO mexa em app/page.tsx nem em componentes (são da T-187).

## T-187 — Tela: áreas "Vender" e "Jogar fora" embaixo do inventário [pendente]

- Refs: US-150, US-151, AC-460, AC-461, AC-464, AC-465
- Arquivos: app/hooks/use-item-drag.ts, app/components/cave/inventory-screen.tsx, app/components/cave/item-drop-zones.tsx, app/components/cave/hud-icons.tsx, app/page.tsx, __tests__/components/be45-areas-inventario.test.tsx
- Modelo: opus
- Esforço: medio
- Notas: depois da T-186 (usa `sellValue`, `canSell` e as mensagens). O arrasto reconhece também as áreas (`data-item-zone`) além dos espaços. CONTRATO JÁ COMMITADO (use, não crie de novo): `SlotView.sellValue?: { matter, industrial }` (sem ele, "Não vende"), `PlayerView.canSell?: boolean` (longe da loja: área apagada, "Só na loja da sua casa"), mensagens `{ type: "sellItem", from }` e `{ type: "discardItem", from }` (InventoryScreen ganha `onSell(from)` e `onDiscard(from)`; app/page.tsx manda as mensagens). NÃO mexa em app/game, app/types, app/lib nem app/services (são da T-186). Ícones de moeda e lixeira em SVG pixelado em hud-icons.tsx.
