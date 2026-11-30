# Tasks: C4 fantasma e limite de itens no chão

> feature: be31-c4-fantasma-limite-chao

## T-131 — C4 sem fantasma e limite de 20 itens no chão [concluida]
- Refs: US-101, US-102, AC-316, AC-317, AC-318, AC-319, AC-320
- Arquivos: app/game/vision.ts, app/components/cave/camera-layer.tsx, app/game/charge.ts, app/game/cave.ts, app/services/cave-session.ts, app/types/notice.ts, app/lib/notice-info.ts, __tests__/game/be31-c4-fantasma-limite-chao.test.ts, __tests__/components/be31-c4-fantasma.test.tsx
- Notas: a view manda uma posição por célula; a tela usa a célula do mapa como chave; `plant` recusa com `ground-full` quando `cave.charges` chega a 20 e avisa o jogador.

## T-132 — No máximo 2 C4 empilhados na mesma célula [concluida]
- Refs: US-103, AC-321, AC-322
- Arquivos: app/game/charge.ts, app/game/cave.ts, app/services/cave-session.ts, app/types/notice.ts, app/lib/notice-info.ts, __tests__/game/be31-c4-fantasma-limite-chao.test.ts
- Notas: `plant` recusa com `cell-full` quando a célula do jogador já tem 2 C4 (de qualquer dono) e avisa o jogador.
