# Tasks: Bandeiras para vencer

> feature: be42-bandeiras-para-vencer

## T-169 — Sala guarda a meta de bandeiras e o lobby mostra [concluida]
- Refs: US-139, AC-421
- Arquivos: app/game/lobby.ts, app/lib/room-messages.ts, app/services/room-socket.ts, app/components/menu/lobby-screen.tsx, __tests__/game/be42-meta-sala.test.ts
- Notas: a meta vai para a partida ao começar (createCaveSession recebe a meta).

## T-170 — Cartão "Criar sala" com a escolha de bandeiras [concluida]
- Refs: US-139, AC-420
- Arquivos: app/components/menu/create-room-card.tsx, app/components/menu/home-screen.tsx, app/hooks/use-lobby.ts, __tests__/components/be42-criar-sala-meta.test.tsx

## T-171 — Captura vale ponto; partida acaba na meta; placar na tela [concluida]
- Refs: US-140, AC-422, AC-423, AC-424
- Arquivos: app/game/ctf.ts, app/game/cave.ts, app/types/cave.ts, app/types/notice.ts, app/lib/notice-info.ts, app/services/cave-session.ts, app/components/cave/score-board.tsx, app/page.tsx, __tests__/game/be42-placar.test.ts, __tests__/components/be42-placar.test.tsx
