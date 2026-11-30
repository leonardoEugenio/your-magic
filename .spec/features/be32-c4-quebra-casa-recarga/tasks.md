# Tasks: C4 quebra a casa e recarga com material industrial

> feature: be32-c4-quebra-casa-recarga

## T-133 — Vida das construções contada em C4 (muro, portão e porta 2; parede da casa 3) [concluida]
- Refs: US-104, AC-323, AC-324, AC-325, AC-326
- Arquivos: app/types/structure.ts, app/game/charge.ts, __tests__/game/be32-c4-quebra-casa-recarga.test.ts
- Notas: muro/portão/porta 200, parede da casa 300; a descrição do C4 na loja muda junto com T-134.

## T-134 — C4 custa 20 de matéria + 5 industrial na loja e na recarga [concluida]
- Refs: US-105, AC-327, AC-328, AC-329, AC-330
- Arquivos: app/game/shop.ts, app/types/weapon.ts, app/game/projectile.ts, app/game/vision.ts, app/services/room-socket.ts, app/lib/room-messages.ts, app/components/cave/ammo-status.tsx, __tests__/game/shop.test.ts
- Notas: campo novo `ammoIndustrialCost` na arma; R sem industrial devolve "no-industrial" e o socket avisa SEM_INDUSTRIAL.
