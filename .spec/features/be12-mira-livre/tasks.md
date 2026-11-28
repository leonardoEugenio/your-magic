# Tasks: Be12 mira livre

> feature: be12-mira-livre

<!--
  Como ler este arquivo (o formato é verificado por `onp-spec audit`):
  - T-xxx = tarefa (código de rastreio, único no projeto inteiro).
  - Toda tarefa referencia em `Refs:` pelo menos uma história de usuário
    (US-xxx) ou critério de aceite (AC-xxx).
  - Toda tarefa lista os arquivos que cria/altera em `Arquivos:` — capriche:
    é o que decide o que `onp-spec plano` roda em PARALELO (arquivos
    disjuntos) e o que roda em sequência.
  - Campos opcionais por tarefa, usados pelo plano de execução:
    `- Modelo: claude-sonnet-5` e `- Esforço: alto` (baixo|medio|alto|xalto|max).
  - Uma tarefa só pode virar [concluida] quando os critérios de aceite dela
    tiverem prova PASS registrada por `onp-spec verify`.
  Status: pendente | em-andamento | concluida
    (atalho: `onp-spec tarefa <feature> <T-xxx> <status>`)
-->

## T-001 — Exibir a mira e enviar seu ângulo [concluida]
- Refs: US-040, AC-125, AC-126
- Arquivos: app/components/cave/cave-view.tsx, app/page.tsx, app/hooks/use-room.ts, app/lib/room-messages.ts, app/types/cave.ts, next.config.ts, playwright.config.ts, __tests__/features/be12-mira-livre.test.tsx, __tests__/services/cave-socket.test.ts, __tests__/services/cave-weapons-socket.test.ts, __tests__/services/forge-socket.test.ts, __tests__/services/projectile-socket.test.ts
- Notas: O movimento de teclado permanece igual; o mouse controla somente o ângulo de ataque.

## T-002 — Orientar golpes corpo a corpo pelo ângulo validado [concluida]
- Refs: US-040, AC-126, AC-128
- Arquivos: app/game/cave.ts, app/game/melee.ts, app/services/cave-session.ts, app/services/room-socket.ts, __tests__/game/cave-attack.test.ts, __tests__/game/vision.test.ts, __tests__/services/cave-socket.test.ts
- Notas: Depende de T-001 para acrescentar o ângulo ao protocolo de ataque.

## T-003 — Simular projéteis na trajetória apontada [concluida]
- Refs: US-040, AC-127, AC-128
- Arquivos: app/game/projectile.ts, app/game/vision.ts, app/types/cave.ts, app/components/cave/cave-view.tsx, app/components/cave/projectile-sprite.tsx, __tests__/game/cave-projectile.test.ts, __tests__/components/projectile-sprite.test.tsx
- Notas: Projéteis devem avançar pela linha vetorial sem atravessar células de colisão.
