# Tasks: Caverna em canvas, movimento liso e rosto que segue a mira

> feature: be15-canvas-fluido

<!--
  Status: pendente | em-andamento | concluida
    (atalho: `onp-spec tarefa <feature> <T-xxx> <status>`)
-->

## T-058 — Teclas seguradas não se perdem ao redesenhar [em-andamento]
- Refs: US-048, AC-157
- Arquivos: app/hooks/use-move-keys.ts, __tests__/hooks/use-move-keys.test.tsx
- Notas: callbacks num ref; o efeito só depende de `enabled`. Corrige o "anda só 1 bloco".
- Esforço: baixo

## T-059 — Mira vai ao servidor e chega aos outros, sem mudar mecânica [em-andamento]
- Refs: US-049, US-050, AC-163, AC-164, AC-165, AC-166
- Arquivos: app/game/cave.ts, app/game/vision.ts, app/types/cave.ts, app/lib/room-messages.ts, app/services/cave-session.ts, app/services/room-socket.ts, app/hooks/use-room.ts, app/lib/aim-throttle.ts, __tests__/game/cave-aim.test.ts, __tests__/services/aim-socket.test.ts, __tests__/lib/aim-throttle.test.ts, __tests__/game/vision.test.ts
- Notas: `aim` guarda só `aimAngle`; `facing` continua só do passo. Cliente limita a 20/s e só manda se mudou ≥ 1°.
- Esforço: medio

## T-060 — Rosto do boneco segue a mira [em-andamento]
- Refs: US-049, AC-162
- Arquivos: app/components/cave/player-sprite.tsx, app/components/cave/cave-view.tsx, app/hooks/use-room.ts, __tests__/components/player-sprite-aim.test.tsx
- Notas: rosto, faixa e braço usam directionForAngle(aimAngle); pernas seguem steps. Depende do campo aimAngle de T-059.
- Esforço: baixo

## T-061 — Arte dos blocos em dados puros para o canvas [pendente]

- Refs: US-047, AC-153
- Arquivos: app/lib/cave-paint.ts, __tests__/lib/cave-paint.test.ts
- Notas: mesma arte do cave-tile.tsx (pedrinhas, tons, juntas, borda, frente, sombra, rachaduras, bandeira).
- Esforço: alto

## T-062 — Movimento em velocidade constante [pendente]

- Refs: US-048, AC-158, AC-159, AC-161
- Arquivos: app/lib/smooth-motion.ts, __tests__/lib/smooth-motion.test.ts
- Notas: função pura advance(state, dt); salto > 1,5 célula vai direto; testes com views em intervalos irregulares.
- Esforço: medio

## T-063 — Imagem do mapa com repintura só do que mudou [pendente]

- Refs: US-047, AC-154
- Arquivos: app/lib/cave-bitmap.ts, __tests__/lib/cave-bitmap.test.ts
- Notas: diffKnown + vizinhas de cima/baixo; usa cave-paint (T-061).
- Esforço: medio

## T-064 — Caverna desenhada em canvas com laço de quadros [pendente]

- Refs: US-047, US-048, AC-152, AC-155, AC-156, AC-160
- Arquivos: app/hooks/use-cave-renderer.ts, app/components/cave/cave-canvas.tsx, app/components/cave/cave-world.tsx, app/components/cave/cave-view.tsx, app/components/cave/cave-light-layer.tsx, app/components/cave/known-tile.tsx, app/components/cave/cave-tile.tsx, app/hooks/use-cave-motion.ts, __tests__/features/be15-canvas.test.tsx, app/tests/be15-fluidez.spec.ts
- Notas: junta T-061, T-062 e T-063. Grade lógica sem desenho continua (AC-155). Bonecos e projéteis numa camada movida por transform.
- Esforço: alto

## T-065 — Testes antigos que olhavam o SVG dos blocos passam a olhar o canvas [pendente]

- Refs: US-047, AC-153, AC-152
- Arquivos: __tests__/components/cave-tile.test.tsx, __tests__/components/cave-flag-c4.test.tsx, __tests__/features/be13-desempenho.test.tsx, __tests__/features/be13-sombra.test.tsx, app/tests/interface-visao.spec.ts, app/tests/caverna.spec.ts, app/tests/be13-camera.spec.ts, app/tests/animacoes-caverna.spec.ts
- Notas: revisão de critérios de be09, be11, be13 e be14 — a prova continua a mesma, só muda onde olhar. Nunca enfraquecer o que o teste exige.
- Esforço: alto
