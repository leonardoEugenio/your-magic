# Tasks: Evento de permanência da mineradora

> feature: be51-evento-mineradora

## T-197 — Regras do evento no motor (30 s, controle, prazo de 3 s, prêmio) [concluida]
- Refs: US-162, US-163, US-164, AC-494, AC-495, AC-496, AC-497, AC-498, AC-499, AC-500, AC-501, AC-502
- Arquivos: app/game/miner.ts, app/game/cave.ts, app/game/vision.ts, app/types/cave.ts, app/types/notice.ts, app/lib/notice-info.ts, __tests__/game/be51-evento-mineradora.test.ts, __tests__/game/be51-avisos-evento.test.ts, test-utils/miner-event.ts, __tests__/game/be19-mineradora.test.ts, __tests__/game/mineradora-tempo-em-segundos.test.ts, .spec/features/be19-mapa-zonas/spec.md
- Notas: `placeBattery` liga por BATTERY_MS = 30 s com `holderId`; `stepMiner` acompanha quem está no círculo (raio 4 do meio), passa o controle, abre/fecha o prazo de 3 s (`graceUntil`) e paga o prêmio no fim. A view leva o círculo em `miner` e o contador em `minerGrace` (só o time da bateria). O AC-220 do be19 muda: a mineradora não entrega mais aos poucos.

## T-198 — Tela: círculo azul, alerta com contador e textos dos avisos [concluida]
- Refs: US-165, AC-496, AC-501, AC-502, AC-503
- Arquivos: app/components/cave/help-hints.tsx, app/components/cave/help-balloon.tsx, __tests__/components/be44-balao-ajuda.test.tsx, app/lib/miner-scene.ts, app/components/cave/miner-grace-alert.tsx, app/components/cave/game-alert.tsx, app/page.tsx, __tests__/components/be51-alerta-evento.test.tsx
- Notas: o círculo é desenhado no PixiJS (azul brilhando, pisca durante os 3 s). O alerta do contador usa a moldura dos avisos do jogo (tom de alarme).

## T-199 — Pixel art da área de extração (círculo do evento) [concluida]
- Refs: AC-496
- Arquivos: app/lib/miner-scene.ts, app/lib/sprites.ts, public/sprites/efeitos/area-extracao.png, public/sprites/efeitos/area-extracao.json, .claude/skills/pixel-art/arte/efeitos/area-extracao.mjs, .claude/skills/pixel-art/arte/cenas/area-extracao-cena.mjs, __tests__/components/be51-alerta-evento.test.tsx
- Notas: pedido do usuário ("use o /pixel-art para criar a área de extração"). O círculo vetorial da T-198 vira a folha `efeitos/area-extracao` (144 × 144, anel de 64 px = 4 células, losangos nos pontos cardeais, ondas no chão e 4 faíscas correndo, 4 quadros a 8 fps). O pulsar e o piscar do prazo continuam por alpha no PixiJS.
