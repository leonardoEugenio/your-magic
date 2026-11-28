# Tasks: Interface em tela cheia da caverna

> feature: be09-interface-caverna

<!--
  Status: pendente | em-andamento | concluida
    (atalho: `onp-spec tarefa <feature> <T-xxx> <status>`)
  Ordem: T-034 primeiro (contrato `origin` + raio). T-035 é a estrutura da
  tela (prioridade do pedido). Depois o refino: cenário, luz, bandeiras,
  boneco e HUD.
-->

## T-034 — Raio de visão de 7 células e origem da janela na view [pendente]
- Refs: US-030, AC-097, AC-017
- Arquivos: app/game/vision.ts, app/types/cave.ts, __tests__/game/vision.test.ts, .spec/features/be02-mapa-caverna/spec.md
- Esforço: medio
- Notas: `VISION_RADIUS = 7` em types/cave.ts; `buildView` esconde célula
  com dx²+dy² > 49 e devolve `origin` (canto superior esquerdo da janela no
  mapa). O teste de AC-017 (be02) que esperava o canto da janela visível
  passa a esperar o canto escondido; registrar no spec do be02.

## T-035 — Estrutura de tela cheia em três faixas [pendente]
- Refs: US-027, AC-088, AC-089, AC-091, AC-092
- Arquivos: app/page.tsx, app/layout.tsx, app/globals.css, app/components/cave/cave-view.tsx, app/tests/interface-tela.spec.ts
- Esforço: alto
- Notas: `h-dvh w-screen overflow-hidden`; HUD superior / área do jogo
  (`container-type: size`) / HUD inferior; grade com
  `width: min(100cqw, 100cqh*21/15)`; `viewport.viewportFit = "cover"` e
  `env(safe-area-inset-*)`; tema escuro da caverna.

## T-036 — Chão com pedrinhas e paredes de pedra em SVG [pendente]
- Refs: US-028, AC-093, AC-094
- Arquivos: app/lib/cave-art.ts, app/components/cave/cave-tile.tsx, __tests__/lib/cave-art.test.ts, __tests__/components/cave-tile.test.tsx
- Esforço: alto
- Notas: depende de T-034 (`origin`). Funções puras `cellHash`,
  `pebblesAt`, `wallTone`. A face da frente aparece quando a célula de
  baixo não é parede. O encaixe em cave-view.tsx é feito em T-037.

## T-037 — Luz suave e área explorada [pendente]
- Refs: US-030, AC-098, AC-099, AC-093, AC-094, AC-089, AC-090
- Arquivos: app/lib/cave-light.ts, app/lib/explored.ts, app/hooks/use-explored.ts, app/components/cave/cave-view.tsx, app/components/cave/cave-hud.tsx, app/page.tsx, app/globals.css, __tests__/lib/cave-light.test.ts, __tests__/lib/explored.test.ts, app/tests/interface-visao.spec.ts
- Esforço: alto
- Notas: depende de T-034, T-035 e T-036. Liga os tiles na grade, a camada
  de sombra desfocada por célula e `data-vis`. `data-cell` continua o que o
  servidor mandou. O desenho ocupa a tela inteira: em volta da janela
  21 × 15, as células lembradas (fora da janela) continuam até as bordas,
  por trás dos HUDs translúcidos (AC-089).

## T-038 — Bandeiras como objetos do jogo [pendente]
- Refs: US-029, AC-095, AC-096
- Arquivos: app/components/cave/flag-object.tsx, __tests__/components/flag-object.test.tsx, app/tests/interface-bandeira.spec.ts
- Esforço: medio
- Notas: depende de T-037 (é ligada na grade lá: bandeira só visível;
  explorada vira pedestal). Mesma estrutura para os dois times.

## T-039 — Boneco com braços, idle e círculo mágico [pendente]
- Refs: US-031, AC-100, AC-101, AC-102
- Arquivos: app/components/cave/player-sprite.tsx, app/components/cave/magic-circle.tsx, __tests__/components/player-sprite.test.tsx, app/tests/interface-boneco.spec.ts
- Esforço: alto
- Notas: keyframes em globals.css (feito junto, depois de T-037). Mantém
  `data-part`, `data-pose` e `data-facing` atuais (testes de be03/be04).

## T-040 — HUD superior compacto [em-andamento]
- Refs: US-027, AC-090, AC-106
- Arquivos: app/components/cave/cave-hud.tsx, app/components/cave/hud-icons.tsx, app/tests/interface-hud.spec.ts
- Esforço: medio
- Notas: mantém o texto "Pontos de matéria: N" e a seta com `data-angle`.
  Faixa paralela: siga a paleta e as decisões de
  `.spec/features/be09-interface-caverna/design.md`. NÃO rode Playwright nem
  `node scripts/verify-tests.mjs` (porta 3100 compartilhada, o E2E roda no
  gate da árvore principal): escreva o teste E2E e valide com
  `node node_modules/.bin/jest <arquivos>` e
  `node node_modules/typescript/bin/tsc --noEmit`. Não mexa em app/page.tsx
  (a T-035 liga as props novas).

## T-041 — Barra de armas em pixel art [em-andamento]
- Refs: US-032, AC-103
- Arquivos: app/components/cave/weapon-bar.tsx, __tests__/components/weapon-bar.test.tsx
- Esforço: medio
- Notas: usa `hud-icons.tsx` (T-040) para o "+". Mantém `data-slot`,
  `data-selected`, `data-weapon`, `data-status` e o tooltip.
  Faixa paralela: siga a paleta e as decisões de
  `.spec/features/be09-interface-caverna/design.md`. NÃO rode Playwright nem
  `node scripts/verify-tests.mjs` (porta 3100 compartilhada, o E2E roda no
  gate da árvore principal): escreva o teste E2E e valide com
  `node node_modules/.bin/jest <arquivos>` e
  `node node_modules/typescript/bin/tsc --noEmit`. Não mexa em app/page.tsx
  (a T-035 liga as props novas).

## T-042 — Forja com carregamento, erro e sucesso com custo [em-andamento]
- Refs: US-032, AC-104, AC-105, AC-106
- Arquivos: app/components/cave/weapon-forge.tsx, app/hooks/use-room.ts, __tests__/components/weapon-forge.test.tsx, app/tests/interface-forja.spec.ts
- Esforço: medio
- Notas: `use-room` guarda o último `forgeResult`; a forja recebe a
  mensagem pronta. Área de mensagem com tamanho fixo.
  Faixa paralela: siga a paleta e as decisões de
  `.spec/features/be09-interface-caverna/design.md`. NÃO rode Playwright nem
  `node scripts/verify-tests.mjs` (porta 3100 compartilhada, o E2E roda no
  gate da árvore principal): escreva o teste E2E e valide com
  `node node_modules/.bin/jest <arquivos>` e
  `node node_modules/typescript/bin/tsc --noEmit`. Não mexa em app/page.tsx
  (a T-035 liga as props novas).
