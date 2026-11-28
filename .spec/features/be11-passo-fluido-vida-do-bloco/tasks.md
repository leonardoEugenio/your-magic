# Tasks: Passo fluido e vida do bloco

> feature: be11-passo-fluido-vida-do-bloco

<!--
  Status: pendente | em-andamento | concluida
    (atalho: `onp-spec tarefa <feature> <T-xxx> <status>`)
-->

## T-045 — Passo com tolerância de 20 ms [pendente]

- Refs: US-035, AC-112, AC-113, AC-016
- Arquivos: app/game/cave.ts, app/types/cave.ts, __tests__/game/cave-walk-pace.test.ts, __tests__/game/cave.test.ts
- Esforço: baixo
- Notas: `move` aceita o passo a partir de 80 ms do último e avança o relógio
  do passo em 100 ms (nunca antes de `now`, então atraso não vira crédito), então a média fica em 10 por segundo.
  O teste do AC-016 passa a checar o limite com tolerância.

## T-046 — Parede com 2 de vida; soco volta a 100 ms [pendente]

- Refs: US-036, AC-114, AC-115, AC-116, AC-117, AC-016, AC-037, AC-065, AC-070, AC-071, AC-072
- Arquivos: app/types/cave.ts, app/game/cave.ts, app/game/area.ts, app/game/melee.ts, app/services/cave-session.ts, app/lib/weapon-fields.ts, app/services/weapon-generator.ts, __tests__/game/cave-wall-health.test.ts, __tests__/game/cave-punch-pace.test.ts, __tests__/game/cave-attack.test.ts, __tests__/game/cave-auto-hit.test.ts, __tests__/game/cave-area.test.ts, __tests__/game/cave-projectile.test.ts, __tests__/game/cave-forge.test.ts, __tests__/game/vision.test.ts, __tests__/services/cave-socket.test.ts, __tests__/services/forge-socket.test.ts, __tests__/services/projectile-socket.test.ts, test-utils/cave-fixture.ts
- Esforço: medio
- Notas: `Cave.wallDamage` guarda o dano já levado por índice de célula.
  `breakArea` tira o dano da arma (mínimo 1) de cada parede atingida e só
  quebra e dá ponto quando a vida chega a 0. Golpe que só racha devolve
  `"cracked"`. Ajusta os testes antigos que
  assumiam "um golpe = um bloco".

## T-047 — Parede rachada na view e na tela [pendente]

- Refs: US-036, AC-118, AC-119
- Arquivos: app/types/cave.ts, app/game/vision.ts, app/components/cave/cave-tile.tsx, app/components/cave/cave-view.tsx, __tests__/game/vision-cracks.test.ts, __tests__/components/cave-tile.test.tsx, __tests__/components/weapon-bar.test.tsx, __tests__/components/projectile-sprite.test.tsx
- Esforço: baixo
- Notas: `PlayerView.cracks` lista as paredes rachadas visíveis, em
  coordenadas da janela. `CaveTile` ganha `cracked` e desenha as rachaduras.
