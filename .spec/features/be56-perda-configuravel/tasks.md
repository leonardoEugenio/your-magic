# Tasks: Perda ao morrer configurável por sala

> feature: be56-perda-configuravel

## T-205 — Corrigir o balão da contagem do saque piscando [pendente]

- Refs: US-176, AC-537, AC-538
- Arquivos: app/components/cave/loot-hint.tsx, app/game/vision.ts, __tests__/components/be56-balao-saque.test.tsx, __tests__/game/be56-tempo-saque.test.ts
- Notas: o `key={hint.remainingMs}` remonta o balão a cada tela; o servidor passa a mandar segundos inteiros.

## T-206 — Regra de saque no motor e no servidor [pendente]

- Refs: US-174, US-175, AC-529, AC-530, AC-531, AC-532, AC-533, AC-534, AC-535, AC-536, AC-513, AC-518
- Arquivos: app/types/loot.ts, app/types/cave.ts, app/game/cave.ts, app/game/grave.ts, app/game/health.ts, app/game/lobby.ts, app/lib/room-messages.ts, app/services/cave-session.ts, app/services/room-socket.ts, __tests__/game/be56-regra-saque.test.ts, __tests__/services/be56-sala-saque.test.ts, __tests__/game/be54-saque-lapide.test.ts, .spec/features/be54-saque-lapide/spec.md, .spec/features/be19-mapa-zonas/spec.md
- Notas: a regra fica em `cave.lootRule`, definida na criação da sala.

## T-207 — Tela: escolher a regra, tooltips e lobby [pendente]

- Refs: US-174, AC-525, AC-526, AC-527, AC-528, AC-529
- Arquivos: app/components/menu/create-room-card.tsx, app/components/menu/loot-rule-field.tsx, app/components/menu/info-tip.tsx, app/components/menu/home-screen.tsx, app/components/menu/lobby-screen.tsx, app/hooks/use-lobby.ts, __tests__/components/be56-criar-sala-saque.test.tsx, __tests__/components/be42-criar-sala-meta.test.tsx
- Notas: depende dos tipos da T-206.
