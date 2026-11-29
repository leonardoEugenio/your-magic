# Tasks: Tiro e dash

> feature: be22-tiro-e-dash

<!--
  Status: pendente | em-andamento | concluida
    (atalho: `onp-spec tarefa <feature> <T-xxx> <status>`)
  Ordem: T-095 desenha a largura que T-094 põe na view; T-097 usa o ponto de
  partida do dash que T-096 põe no SpriteState.
-->

## T-094 — Motor: projétil com velocidade e largura [concluida]
- Refs: US-074, AC-243, AC-244, AC-245, AC-246
- Arquivos: app/game/projectile.ts, app/types/weapon.ts, app/types/cave.ts, app/game/shop.ts, app/lib/weapon-schema.ts, app/game/vision.ts, __tests__/game/be22-tiro.test.ts, __tests__/game/cave-projectile.test.ts, __tests__/game/be17-pistola-arco.test.ts, __tests__/game/shop.test.ts, __tests__/services/projectile-socket.test.ts
- Esforço: medio

## T-095 — Arte: flecha e bala em pixel art [concluida]
- Refs: US-075, AC-247
- Arquivos: .claude/skills/pixel-art/arte/efeitos/projeteis.mjs, public/sprites/efeitos/projeteis.png, public/sprites/efeitos/projeteis.json, app/components/cave/projectile-sprite.tsx, app/globals.css, __tests__/components/be22-projetil-pixel.test.tsx, __tests__/components/be17-animacoes.test.tsx
- Esforço: medio

## T-096 — Motor: dash com duração que fere o caminho todo [concluida]
- Refs: US-076, AC-248, AC-249, AC-250, AC-251, AC-252, AC-253, AC-254
- Arquivos: app/game/melee.ts, app/game/dash.ts, app/game/cave.ts, app/game/vision.ts, app/types/cave.ts, app/types/weapon.ts, app/game/shop.ts, app/services/cave-session.ts, __tests__/game/be22-dash.test.ts
- Esforço: alto

## T-097 — Arte: dash como raio reto com partículas [concluida]
- Refs: US-077, AC-255
- Arquivos: .claude/skills/pixel-art/arte/efeitos/raio-dash.mjs, public/sprites/efeitos/raio-dash.png, public/sprites/efeitos/raio-dash.json, app/components/cave/dash-effect.tsx, app/components/cave/player-sprite.tsx, app/components/cave/camera-layer.tsx, app/components/cave/cave-view.tsx, app/globals.css, __tests__/components/be22-raio-dash.test.tsx
- Esforço: medio

## T-098 — O próprio tiro por cima da sombra [concluida]
- Refs: US-078, AC-256
- Arquivos: app/tests/be22-tiro-na-sombra.spec.ts
- Esforço: medio

## T-099 — Som de acerto do tiro [concluida]
- Refs: US-079, AC-257, AC-258
- Arquivos: app/game/projectile.ts, app/types/cave.ts, app/game/vision.ts, app/lib/alarm-sound.ts, app/hooks/use-hit-sound.ts, app/components/cave/cave-view.tsx, __tests__/game/be22-acerto.test.ts, __tests__/hooks/be22-som-acerto.test.tsx
- Esforço: baixo

## T-100 — Tela tremendo e cantos vermelhos ao levar dano [concluida]
- Refs: US-080, AC-259
- Arquivos: app/hooks/use-hurt-flash.ts, app/components/cave/cave-view.tsx, app/globals.css, __tests__/components/be22-dano-na-tela.test.tsx
- Esforço: baixo

## T-101 — Arco: 600 ms entre flechas [concluida]
- Refs: US-074, AC-260, AC-200
- Arquivos: app/game/shop.ts, __tests__/game/be22-arco.test.ts, __tests__/game/be17-pistola-arco.test.ts
- Esforço: baixo
