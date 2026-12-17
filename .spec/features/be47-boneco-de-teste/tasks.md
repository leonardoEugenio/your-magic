# Tasks: Boneco de teste (espantalho) ao lado da casa

> feature: be47-boneco-de-teste

## T-190 — Servidor: espantalho no quintal, volta sozinho, fora do placar [concluida]
- Refs: US-154, AC-473, AC-474, AC-475, AC-476
- Arquivos: app/game/dummy.ts, app/types/cave.ts, app/game/cave.ts, app/game/health.ts, app/game/roster.ts, app/game/ctf.ts, app/game/turret.ts, app/game/slide.ts, app/game/vision.ts, app/services/cave-session.ts, __tests__/game/be47-boneco-de-teste.test.ts
- Notas: o espantalho é um CavePlayer com `dummy`, do time adversário ao da casa.

## T-191 — Tela: arte do espantalho, números de dano e pisca vermelho [concluida]
- Refs: US-155, AC-477, AC-478, AC-479
- Arquivos: .claude/skills/pixel-art/arte/personagens/espantalho.mjs, public/sprites/personagens/espantalho.png, public/sprites/personagens/espantalho.json, app/lib/sprites.ts, app/lib/dummy-art.ts, app/lib/actor-scene.ts, app/components/cave/damage-numbers.tsx, app/components/cave/player-sprite.tsx, app/globals.css, __tests__/lib/be47-espantalho-arte.test.ts, __tests__/components/be47-numeros-de-dano.test.tsx
- Notas: depende de T-190 (campo `dummy` no SpriteState).
