# Tasks: Loja de armas e equipamentos

> feature: be14-loja-de-armas

<!--
  Status: pendente | em-andamento | concluida
    (atalho: `onp-spec tarefa <feature> <T-xxx> <status>`)
  Ordem: T-052 (catálogo) → T-053 (C4 no motor) → T-054 (socket) → T-055 (tela da loja).
  T-056 (desenho da bandeira e do C4) só depende de T-053.
  Contrato já commitado (tipos compartilhados, NÃO mude as assinaturas):
    app/types/shop.ts — SHOP_ITEM_IDS, ShopItemId, ShopCategory, ShopItem, BuyResult
    app/types/weapon.ts — Weapon.plantable?: boolean (C4)
    app/types/cave.ts — PlantedCharge, Cave.charges, PlayerView.charges?: Position[]
  Funções combinadas:
    app/game/shop.ts — SHOP_ITEMS: readonly ShopItem[] · shopItem(id): ShopItem ·
      buyItem(cave, playerId, itemId: ShopItemId): BuyResult
    app/game/charge.ts — plantCharge(cave, player, now) (chamado por attack) ·
      detonate(cave, playerId): number (quantos C4 explodiram)
    CaveSession — buyItem(playerId, itemId): BuyResult · detonate(playerId): boolean
-->

## T-052 — Catálogo da loja e compra no motor do jogo [concluida]
- Refs: US-043, US-044, AC-137, AC-141, AC-142, AC-143, AC-144
- Arquivos: app/types/shop.ts, app/game/shop.ts, app/types/weapon.ts, __tests__/game/shop.test.ts
- Esforço: medio
- Notas: `SHOP_ITEMS` em app/game/shop.ts monta cada arma a partir do soco
  (`punchValues`) com os atributos da tabela do Catálogo; `buyItem(cave, id,
  itemId)` devolve "bought" | "no-matter" | "no-slot" | "unknown-player".
  Compra põe a arma pronta no primeiro espaço livre, seleciona e conta em
  `forges` (brilho roxo). `Weapon` ganha `plantable?: boolean` (C4).

## T-053 — C4 plantado e detonado no motor do jogo [concluida]
- Refs: US-044, AC-145, AC-146, AC-147
- Arquivos: app/game/charge.ts, app/game/cave.ts, app/types/cave.ts, app/game/vision.ts, __tests__/game/c4.test.ts
- Esforço: medio
- Notas: `Cave.charges` (dono, posição, arma). `attack` com arma `plantable`
  planta na célula do jogador e gasta 1 carga; `detonate(cave, id)` explode
  todos os C4 do dono com `breakArea` (explosão, sem parede atingida).
  `removePlayer` tira os C4 do dono. A view ganha `charges` (células visíveis).

## T-054 — Mensagens de compra e detonação no servidor [em-andamento]
- Refs: US-043, AC-137, AC-138, AC-139, AC-146
- Arquivos: app/lib/room-messages.ts, app/services/room-socket.ts, app/services/cave-session.ts, __tests__/services/shop-socket.test.ts
- Esforço: medio
- Notas: mensagens `buyItem` (`item`: enum do catálogo, campos extras
  ignorados pelo Zod) e `detonate`. Erros `MATERIA_INSUFICIENTE` ("Matéria
  insuficiente para comprar") e `SEM_ESPACO`. WebSocket, sem rota HTTP:
  nada a documentar no Scalar.

## T-055 — Painel da loja na tela e forja por IA desligada [em-andamento]
- Refs: US-043, AC-136, AC-138, AC-140
- Arquivos: app/components/cave/weapon-shop.tsx, app/components/cave/cave-hud.tsx, app/page.tsx, app/hooks/use-room.ts, app/hooks/use-move-keys.ts, app/lib/forge-flag.ts, playwright.config.ts, __tests__/components/weapon-shop.test.tsx, __tests__/lib/forge-flag.test.ts, app/tests/loja.spec.ts
- Esforço: medio
- Notas: botão "Loja" no HUD de cima; tecla B abre/fecha, Esc fecha; com a
  loja aberta as teclas do jogo param. Cada item mostra nome, descrição,
  preço e "Comprar" (desabilitado com o motivo). A forja só aparece com
  `NEXT_PUBLIC_WEAPON_FORGE=on` (ligada no servidor dos E2E). Tecla F envia
  `detonate`.

## T-056 — Bandeira e C4 desenhados na caverna [concluida]
- Refs: US-045, AC-148, AC-145
- Arquivos: app/components/cave/cave-tile.tsx, app/components/cave/known-tile.tsx, app/components/cave/cave-world.tsx, app/components/cave/c4-sprite.tsx, __tests__/components/cave-tile.test.tsx, __tests__/components/cave-flag-c4.test.tsx
- Esforço: baixo
- Notas: célula `r`/`b` desenha o chão com uma bandeira da cor do time por
  cima (`data-flag="vermelho"|"azul"`), na janela e na memória. C4 plantado
  visível vira um desenho na célula (`data-c4`). Com a câmera da be13, a
  bandeira fica em known-tile.tsx e o C4 nas células da janela em cave-world.tsx.
