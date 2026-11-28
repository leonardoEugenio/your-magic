# Tasks: Mapa da caverna

> feature: be02-mapa-caverna

<!--
  Status: pendente | em-andamento | concluida
    (atalho: `onp-spec tarefa <feature> <T-xxx> <status>`)
  Contrato de tipos em design.md — T-005 e T-006 dependem só de T-004.
-->

## T-004 — Tipos da caverna e geração do mapa [pendente]

- Refs: US-004, AC-010, AC-011
- Arquivos: app/types/cave.ts, app/lib/random.ts, app/game/map.ts, __tests__/game/map.test.ts
- Esforço: alto
- Notas: `app/types/cave.ts` já nasce com o contrato do design.md (commit de contrato antes das faixas); ajuste só se necessário. PRNG determinístico por semente.

## T-005 — Regras da caverna: nascer, andar, socar, trocar de time [pendente]

- Refs: US-005, AC-009, AC-012, AC-013, AC-014, AC-016, AC-022, AC-024
- Arquivos: app/game/cave.ts, __tests__/game/cave.test.ts
- Esforço: medio
- Notas: Depende de T-004. Funções sem I/O; tempo (`now`) injetado.

## T-006 — Visão em linha reta e seta para a bandeira [pendente]

- Refs: US-006, US-007, AC-017, AC-018, AC-019, AC-020
- Arquivos: app/game/vision.ts, __tests__/game/vision.test.ts
- Esforço: medio
- Notas: Depende de T-004. Monta a caverna nos testes à mão (sem `cave.ts`),
  usando só os tipos de `app/types/cave.ts`.

## T-007 — Servidor: sessão da caverna e mensagens de movimento/visão [pendente]

- Refs: US-004, AC-009, AC-015, AC-019, AC-022, AC-023
- Arquivos: app/lib/room-messages.ts, app/services/cave-session.ts, app/services/room-socket.ts, server.ts, __tests__/services/cave-socket.test.ts
- Esforço: alto
- Notas: Depende de T-005 e T-006. Os tipos das mensagens `move` e `view` já estão em `app/lib/room-messages.ts` (commit de contrato); falta o comportamento. Semente por `MAP_SEED`. Os testes de
  be01 (`__tests__/services/room-socket.test.ts`) precisam continuar passando.

## T-008 — Tela da caverna, painel e controles [pendente]

- Refs: US-005, US-006, US-007, AC-009, AC-012, AC-013, AC-015, AC-017, AC-020
- Arquivos: app/hooks/use-room.ts, app/hooks/use-move-keys.ts, app/components/cave/cave-view.tsx, app/components/cave/cave-hud.tsx, app/page.tsx, playwright.config.ts, app/tests/caverna.spec.ts
- Esforço: medio
- Notas: Depende de T-007. Os testes E2E de be01 (`app/tests/sala.spec.ts`)
  precisam continuar passando.
