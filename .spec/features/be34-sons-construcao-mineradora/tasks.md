# Tasks: Sons de construção, porta, mineradora, mina e troca de item

> feature: be34-sons-construcao-mineradora

<!--
  Status: pendente | em-andamento | concluida
    (atalho: `onp-spec tarefa <feature> <T-xxx> <status>`)
-->

## T-136 — Catálogo com os 7 sons novos e arquivos em public/sounds [concluida]
- Refs: US-111, AC-342, AC-343
- Arquivos: public/sounds, app/types/sound.ts, app/lib/sound-catalog.ts, app/lib/sound-schema.ts, __tests__/lib/be29-catalogo-sons.test.ts, .spec/features/be29-sons-no-jogo/spec.md, __tests__/game/be24-audicao.test.ts, .spec/features/be24-sons-equipamentos/spec.md, __tests__/lib/be34-catalogo-sons.test.ts
- Notas: copia os aprovados de `prontos/` para `public/sounds/` em WAV mono; mede o RMS de cada um e calcula o volume pelo
  alvo da ASM-230. Tipos: sons do mundo novos, `troca-item` como som local e `mineradora-ligada` como som em loop.
  O AC-295/296 da be29 passa a falar dos 9 sons de combate (o equilíbrio do catálogo todo é o AC-343).

## T-137 — Servidor: construção, porta, partida da mineradora e bip da mina [concluida]
- Refs: US-107, US-108, US-109, AC-335, AC-336, AC-337, AC-340
- Arquivos: app/types/sound.ts, app/game/structures.ts, app/game/cave.ts, app/game/miner.ts, app/game/sound.ts, app/game/step-sounds.ts, app/types/cave.ts, app/services/cave-session.ts, __tests__/game/be34-sons-mundo.test.ts
- Notas: depende de T-136. `build` e `placeBattery` registram o som; `move` chama `stepSounds` (porta ao entrar/sair da
  célula, bip ao chegar a < 10 células de uma mina). O bip é um som com `listenerId`: `soundsHeardBy` só o entrega a esse jogador.

## T-138 — Servidor: zumbido da mineradora na view [concluida]
- Refs: US-108, AC-338
- Arquivos: app/game/miner.ts, app/game/vision.ts, app/types/cave.ts, __tests__/game/be34-zumbido-view.test.ts
- Notas: depende de T-136. `minerHumFor(cave, player, now)` devolve `{ dx, dy }` com bateria, 1,1 s após o encaixe e a
  menos de 50 células; a view leva em `minerHum`.

## T-139 — Navegador: zumbido em loop e troca de item [concluida]
- Refs: US-108, US-110, AC-339, AC-341
- Arquivos: app/lib/sound-player.ts, app/hooks/use-miner-hum.ts, app/hooks/use-hurt-sound.ts, app/components/cave/cave-view.tsx, __tests__/lib/be34-zumbido-loop.test.ts, __tests__/hooks/be34-troca-item.test.tsx
- Notas: depende de T-136 e T-138. Tocador de loop: um som por vez, ao terminar emenda a próxima variação; volume e pan
  mudam no ganho e no panner (sem recomeçar). `usePlayerSounds` ganha o espaço selecionado.
