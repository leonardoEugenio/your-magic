# Tasks: Controles, barra de armas e boneco

> feature: be03-controles-armas-boneco

<!--
  Status: pendente | em-andamento | concluida
    (atalho: `onp-spec tarefa <feature> <T-xxx> <status>`)
  Contrato (tipos em app/types/cave.ts e mensagens em app/lib/room-messages.ts)
  já commitado antes das faixas — ver design.md.
-->

## T-009 — Regras: virar, bater com Espaço e barra de armas [pendente]

- Refs: US-008, US-009, AC-013, AC-014, AC-016, AC-024, AC-025, AC-027, AC-028, AC-029, AC-037
- Arquivos: app/game/cave.ts, __tests__/game/cave.test.ts
- Esforço: alto
- Notas: `move(cave, id, direction, now)` só anda ou bloqueia, sempre vira o
  boneco (`facing`) e soma `steps` ao andar. `attack(cave, id, now)` usa a arma
  do espaço selecionado (vazio = nada), alcance 1, intervalo da arma; soma
  `punches` sempre que o soco sai (inclusive no ar). `selectSlot(cave, id, 0..8)`
  e `cycleSlot(cave, id, +1|-1)` com volta. Nascimento virado para o inimigo.
  Atualizar os testes de be02 (AC-013, AC-014, AC-016) para a nova regra.

## T-010 — Visão: estado do boneco e da barra na view [pendente]

- Refs: US-011, AC-026, AC-033, AC-036
- Arquivos: app/game/vision.ts, __tests__/game/vision.test.ts
- Esforço: medio
- Notas: Preencher `self`, `slots`, `selectedSlot` e os campos de boneco
  (`facing`, `weapon`, `steps`, `punches`) de cada jogador visível.

## T-011 — Servidor: mensagens de bater e trocar de arma [pendente]

- Refs: US-008, US-009, AC-013, AC-015, AC-027, AC-028
- Arquivos: app/game/cave.ts, app/services/cave-session.ts, app/services/room-socket.ts, __tests__/services/cave-socket.test.ts
- Esforço: medio
- Notas: Depende de T-009 (lista `app/game/cave.ts` para rodar depois dela; só use as funções que T-009 criou, ajustando-as apenas se faltar algo). Tratar `attack`, `selectSlot` e `cycleSlot`; reenviar as views a quem
  enxerga a mudança. Atualizar o teste de be02 AC-015 (agora quebra com
  `attack`).

## T-012 — Tela cheia, botão de trocar de time, barra de armas e teclas [pendente]

- Refs: US-008, US-009, US-010, AC-013, AC-025, AC-026, AC-027, AC-028, AC-029, AC-030, AC-031
- Arquivos: app/page.tsx, app/hooks/use-room.ts, app/hooks/use-move-keys.ts, app/components/cave/weapon-bar.tsx, app/components/cave/cave-hud.tsx, app/tests/caverna.spec.ts, app/tests/sala.spec.ts, app/tests/controles.spec.ts
- Esforço: alto
- Notas: Espaço → `attack` (sem rolar a página); 1–9 → `selectSlot`; rodinha →
  `cycleSlot` (listener não passivo). Lista de times só aparece pelo botão
  "Trocar de time". Atualizar os E2E de be01 (sala.spec.ts) e be02
  (caverna.spec.ts) para a lista de times atrás do botão e o soco no Espaço.

## T-013 — Boneco: corpo, rosto, braços, pernas, arma e nome [pendente]

- Refs: US-011, AC-032, AC-033, AC-034, AC-035, AC-036
- Arquivos: app/components/cave/player-sprite.tsx, app/components/cave/cave-view.tsx, app/tests/boneco.spec.ts
- Esforço: medio
- Notas: SVG com `data-facing`, `data-pose` (parado | andando | batendo),
  `data-weapon`, `data-team`. Pernas alternam pela paridade de `steps` e
  ficam "andando" ~200 ms quando `steps` muda; braço "batendo" ~150 ms quando
  `punches` muda.
