# Tasks: Custo industrial das armas e dispersão da pistola e da sniper

> feature: be48-custo-industrial-e-dispersao

## T-193 — 5 de material industrial nas armas da loja (menos o Arco) [concluida]
- Refs: US-157, AC-481, AC-482
- Arquivos: app/game/shop-catalog.ts, __tests__/game/be48-custo-industrial.test.ts, __tests__/game/be45-vender-jogar-fora.test.ts
- Notas: o campo `industrialPrice` e a mensagem "no-industrial" já existem (be32).

## T-194 — Dispersão da Pistola e da Sniper sem mira ou andando [concluida]
- Refs: US-158, AC-483, AC-484
- Arquivos: app/types/weapon.ts, app/types/cave.ts, app/game/spread.ts, app/game/projectile.ts, app/game/shop-catalog.ts, __tests__/game/be48-dispersao.test.ts
- Notas: o sorteio usa `cave.random` (os testes fixam), senão Math.random.
