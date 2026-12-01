# Tasks: Poções de vida (pequena, média e grande)

> feature: be40-pocoes-de-vida

## T-164 — Regras das poções no motor, na loja e nas mensagens [pendente]

- Refs: US-134, US-135, US-136, US-137, AC-405, AC-406, AC-408, AC-409, AC-410, AC-411, AC-412, AC-413, AC-416
- Arquivos: app/game/potion.ts, app/types/notice.ts, app/lib/notice-info.ts, app/types/weapon.ts, app/types/shop.ts, app/game/shop-catalog.ts, app/types/cave.ts, app/game/cave.ts, app/game/weapon-wait.ts, app/game/vision.ts, app/services/cave-session.ts, app/lib/room-messages.ts, app/services/game-messages.ts, app/types/sound.ts, app/lib/sound-catalog.ts, app/lib/shop-tabs.ts, __tests__/game/be40-pocoes.test.ts
- Notas: a poção é um item com `potion` (cura, aplicação, ganhos). Clique esquerdo começa a aplicação em si; mensagem `healAlly` (F) começa no aliado mais perto. `stepPotions` termina a aplicação depois de 800 ms (cura até o máximo, gasta a poção, som `cura-refrigerante`, contador `heals` do curado). A view leva o convite (`healHint` com o nome) e a espera no anel.
- Esforço: alto

## T-165 — Arte: ícones das três poções e bolhas verdes de cura [pendente]

- Refs: US-134, US-137, AC-407, AC-415
- Arquivos: .claude/skills/pixel-art/arte/itens/itens.mjs, .claude/skills/pixel-art/arte/efeitos/bolhas-cura.mjs, .claude/skills/pixel-art/SKILL.md, .claude/skills/pixel-art/previa, .claude/skills/pixel-art/prontos, public/sprites/itens, public/sprites/efeitos
- Notas: skill `pixel-art` (feita em paralelo). Ícones `pocao-vida-pequena|media|grande` na folha de itens; folha `efeitos/bolhas-cura` com 8 quadros de 16×24, âncora nos pés.
- Esforço: medio

## T-166 — Poções na tela: convite do F, bolhas, ícones e som [pendente]

- Refs: US-136, US-137, AC-407, AC-411, AC-412, AC-414, AC-415, AC-416
- Arquivos: app/lib/f-key.ts, app/components/cave/heal-hint.tsx, app/components/cave/chest-hint.tsx, app/components/cave/turret-reload-hint.tsx, app/components/cave/cave-hud.tsx, app/page.tsx, app/hooks/use-room.ts, app/lib/weapon-art.ts, app/lib/heal-bubbles.ts, app/lib/actor-scene.ts, app/lib/sprites.ts, .claude/skills/gerar-audio, public/sounds, __tests__/lib/be40-pocoes-tela.test.ts
- Notas: depende de T-164 (tipos e view) e T-165 (folhas). F decide em `app/lib/f-key.ts`: convite de cura → `healAlly`; senão o que já fazia. Bolhas tocam 1 s a cada mudança de `heals` no boneco. O som vem da variação aprovada em `gerar-audio` (mono em public/sounds).
- Esforço: medio
