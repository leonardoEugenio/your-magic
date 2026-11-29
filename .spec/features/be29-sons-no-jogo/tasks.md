# Tasks: Sons no jogo — distância, direção e parâmetros por som

> feature: be29-sons-no-jogo

<!--
  Status: pendente | em-andamento | concluida
    (atalho: `onp-spec tarefa <feature> <T-xxx> <status>`)
-->

## T-120 — Catálogo de sons e arquivos em public/sounds [em-andamento]
- Refs: US-092, AC-295, AC-296
- Arquivos: public/sounds, app/lib/sound-catalog.ts, app/types/sound.ts, app/lib/sound-schema.ts, __tests__/lib/be29-catalogo-sons.test.ts, __tests__/features/be24-sons-equipamentos.test.ts, .spec/features/be24-sons-equipamentos/spec.md
- Notas: converte os aprovados da be24 para WAV mono em `public/sounds/<efeito>-vN.wav`; catálogo com arquivos, volume,
  altura, variação de altura, volume medido (dB) e perfil de audição. O AC-270 da be24 passa a ser "só os aprovados no jogo".

## T-121 — Servidor: eventos de som e quem ouve [pendente]

- Refs: US-090, AC-290, AC-291
- Arquivos: app/game/sound.ts, app/types/cave.ts, app/game/cave.ts, app/game/projectile.ts, app/game/charge.ts, app/game/area.ts, app/game/dash.ts, app/game/miner.ts, app/game/health.ts, app/services/cave-session.ts, app/services/room-socket.ts, app/lib/room-messages.ts, __tests__/game/be29-eventos-som.test.ts
- Notas: depende de T-120 (alcance de cada som). `emitSound` registra; `soundsHeardBy` filtra por alcance e dá a posição
  relativa; a sessão esvazia a fila e o socket manda `{ type: "sounds" }` a cada jogador.

## T-122 — Navegador: tocador com distância, lado, altura e limites [pendente]

- Refs: US-090, US-091, US-093, AC-292, AC-293, AC-294, AC-297, AC-298
- Arquivos: app/lib/sound-player.ts, app/lib/alarm-sound.ts, app/hooks/use-hurt-sound.ts, app/hooks/use-room.ts, app/components/cave/cave-view.tsx, __tests__/lib/be29-tocador.test.ts, __tests__/hooks/be29-som-dano.test.tsx
- Notas: depende de T-120 e T-121. Web Audio: buffer decodificado uma vez, ganho × queda da distância, StereoPanner,
  playbackRate com a altura; o som chega pela mensagem do socket, sem estado do React.
