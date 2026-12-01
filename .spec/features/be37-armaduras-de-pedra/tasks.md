# Tasks: Armaduras de pedra (leve, média e pesada)

> feature: be37-armaduras-de-pedra

## T-144 — Regras das armaduras no motor e na loja [pendente]

- Refs: US-118, US-119, AC-353, AC-354, AC-355, AC-356, AC-357, AC-358, AC-359, AC-360, AC-361
- Arquivos: app/game/armor.ts, app/game/armor-catalog.ts, app/types/weapon.ts, app/types/shop.ts, app/game/shop-catalog.ts, app/game/shop.ts, app/game/inventory.ts, app/game/health.ts, app/game/projectile.ts, app/game/knockback.ts, app/game/dash.ts, app/game/cave.ts, __tests__/game/be37-armaduras.test.ts
- Notas: `armor` da arma vira os parâmetros (`ArmorStats`); as contas puras ficam em `app/game/armor.ts` (dano, velocidade, vida máxima, empurrão, durabilidade). O tipo do dano sai da causa (C4/mina = explosão) e o tiro avisa que é projétil.
- Esforço: alto

## T-145 — Arte de pedra: ícones e corpo das três armaduras [pendente]

- Refs: US-120, AC-362, AC-363
- Arquivos: .claude/skills/pixel-art/kit/pixel.mjs, .claude/skills/pixel-art/arte/itens/itens.mjs, .claude/skills/pixel-art/arte/personagens/aventureiro.mjs, .claude/skills/pixel-art/arte/personagens/armaduras.mjs, public/sprites/itens, public/sprites/personagens, .claude/skills/pixel-art/prontos
- Notas: skill `pixel-art`; uma folha por peso e time (`personagens/armadura-<peso>-<time>`), mesmos quadros do aventureiro; ícones `armadura-leve|media|pesada` na folha de itens.
- Esforço: alto

## T-146 — Armadura no boneco, no Tab e na previsão do passo [pendente]

- Refs: US-119, US-120, AC-357, AC-359, AC-362, AC-363
- Arquivos: app/game/vision.ts, app/types/cave.ts, app/lib/sprites.ts, app/lib/actor-scene.ts, app/lib/weapon-art.ts, app/lib/scope-view.ts, app/components/cave/inventory-hero.tsx, app/components/cave/inventory-screen.tsx, app/components/cave/status-bars.tsx, app/components/cave/health-bar.tsx, app/components/cave/player-sprite.tsx, __tests__/lib/be37-armadura-visual.test.ts
- Notas: depende de T-144 (tipos) e T-145 (folhas). A view leva a armadura do corpo (`SpriteState.armor`), a vida máxima e a velocidade da armadura vestida.
- Esforço: medio
