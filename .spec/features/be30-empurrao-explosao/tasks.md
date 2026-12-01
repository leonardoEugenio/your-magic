# Tasks: Empurrão da explosão de verdade

> feature: be30-empurrao-explosao

## T-130 — Empurrão do C4 célula a célula, sem controle e sem animação [concluida]
- Refs: US-100, AC-310, AC-311, AC-312, AC-313, AC-314, AC-315
- Arquivos: app/game/knockback.ts, app/game/charge.ts, app/game/cave.ts, app/types/cave.ts, app/services/cave-session.ts, __tests__/game/be30-empurrao-explosao.test.ts, __tests__/game/be17-c4-empurrao.test.ts
- Notas: estado `knockback` no jogador (passo, células, ritmo); `stepKnockbacks` no relógio do jogo; `move` e `attack` recusam durante o empurrão.
