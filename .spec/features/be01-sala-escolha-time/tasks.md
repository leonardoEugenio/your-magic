# Tasks: Sala única e escolha de time

> feature: be01-sala-escolha-time

<!--
  Status: pendente | em-andamento | concluida
    (atalho: `onp-spec tarefa <feature> <T-xxx> <status>`)
-->

## T-001 — Regras da sala em memória (lógica pura) [concluida]
- Refs: US-001, US-002, AC-001, AC-002, AC-003, AC-004, AC-005, AC-006, AC-008
- Arquivos: app/types/room.ts, app/game/room.ts, __tests__/game/room.test.ts
- Esforço: medio
- Notas: Funções puras sem I/O — `createRoom`, `joinRoom(username)`,
  `chooseTeam(playerId, team)`, `leaveRoom(playerId)`, `roomSnapshot()`.
  Validação do username com Zod (3–16, `[A-Za-z0-9_]`, unicidade
  case-insensitive). Limite de 5 por time em constante. Erros como resultado
  tipado (`{ ok: false, error: "USERNAME_INVALIDO" | "USERNAME_EM_USO" | "TIME_CHEIO" }`),
  sem exceções.

## T-002 — Servidor WebSocket da sala [concluida]
- Refs: US-003, AC-002, AC-003, AC-005, AC-007, AC-008
- Arquivos: server.ts, app/lib/room-messages.ts, app/services/room-socket.ts, __tests__/services/room-socket.test.ts, package.json
- Esforço: alto
- Notas: Depende de T-001. `server.ts` é o servidor customizado do Next
  (rodado com `tsx`), com `ws` no caminho `/ws` e repasse dos demais upgrades
  para o HMR do Next. Mensagens cliente→servidor (`join`, `chooseTeam`) e
  servidor→cliente (`joined`, `room`, `error`) validadas com Zod em
  `app/lib/room-messages.ts`. A cada mudança o servidor transmite o snapshot da
  sala a todos. Conexão fechada chama `leaveRoom`. Scripts `dev`/`start` passam
  a usar `server.ts`. Teste de integração com `ws` real em porta aleatória.

## T-003 — Telas de entrada e da sala [concluida]
- Refs: US-001, US-002, US-003, AC-001, AC-002, AC-003, AC-004, AC-005, AC-006, AC-007, AC-008
- Arquivos: app/page.tsx, app/layout.tsx, app/globals.css, app/hooks/use-room.ts, app/components/room/join-form.tsx, app/components/room/team-board.tsx, app/tests/sala.spec.ts
- Esforço: medio
- Notas: Depende de T-002. Tela inicial com campo de username; depois a tela
  da sala com três colunas (Vermelho, Azul, Sem time) e botões para entrar em
  cada time. Mensagens de erro exatamente como na spec. E2E com Playwright
  usando dois contextos de navegador para os critérios de tempo real.
