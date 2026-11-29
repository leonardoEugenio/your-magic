# Tasks: Otimização da visão e da sombra

> feature: be20-otimiza-visao

<!--
  Status: pendente | em-andamento | concluida
    (atalho: `onp-spec tarefa <feature> <T-xxx> <status>`)
  Ordem: T-088 depende de T-087 (a visão guardada volta a mesma lista, e é
  isso que o servidor compara para saber se a visão mudou). T-089 é
  independente das duas. T-090 mexe no mesmo arquivo da T-088 e vem depois dela.
-->

## T-087 — Servidor: visão guardada por jogador e linha de visão sem alocação [concluida]
- Refs: US-068, AC-227, AC-228, AC-229, AC-230, AC-231
- Arquivos: app/game/vision.ts, app/game/line-of-sight.ts, __tests__/game/be20-visao-rapida.test.ts
- Esforço: medio
- Notas: `hasLineOfSight` percorre a linha sem montar array de pontos (mesma
  regra das quinas). `buildView` guarda `sightRows` por jogador até mudar a
  célula dele ou o conteúdo de `cave.map.cells`; a célula acesa usa
  `sightRows` em vez de refazer a linha de visão.

## T-088 — Rede: mandar a visão do mapa só quando muda [pendente]

- Refs: US-069, AC-232, AC-233
- Arquivos: app/services/room-socket.ts, app/hooks/use-room.ts, app/lib/room-messages.ts, __tests__/lib/be20-visao-rede.test.ts
- Esforço: baixo
- Notas: depende de T-087. O servidor lembra a última `sightRows` mandada a
  cada jogador e omite quando é a mesma; a tela completa a view com a última
  recebida.

## T-089 — Cliente: sombra do tamanho do mapa, escrita direto na imagem [concluida]
- Refs: US-070, AC-234, AC-235
- Arquivos: app/lib/light-map.ts, app/lib/cave-scene.ts, __tests__/lib/be17-light-map.test.ts, __tests__/lib/be20-sombra-leve.test.ts
- Esforço: medio
- Notas: a imagem de luz passa a ter MAP_WIDTH × MAP_HEIGHT pixels, presa em
  (0, 0); fora do mapa, faixas totalmente escuras desenhadas uma vez. A
  ImageData é reaproveitada e escrita byte a byte.

## T-090 — Rede: a mira entra no próximo tick [pendente]

- Refs: US-069, AC-236
- Arquivos: app/services/room-socket.ts, __tests__/services/be20-mira-no-tick.test.ts
- Esforço: baixo
- Notas: depois de T-088. `aim` aceito só marca que há views pendentes; o
  relógio manda as views no próximo tick (junto com o passo dos projéteis).
