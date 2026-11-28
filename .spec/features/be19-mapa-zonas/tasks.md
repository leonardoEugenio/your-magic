# Tasks: Mapa em zonas

> feature: be19-mapa-zonas

<!--
  Status: pendente | em-andamento | concluida
    (atalho: `onp-spec tarefa <feature> <T-xxx> <status>`)
  Ordem: T-081 (contrato) vem primeiro; T-082 a T-085 dependem dele e têm
  arquivos disjuntos entre si.
  Contrato (T-081 cria; as outras NÃO mudam estas assinaturas):
    app/types/cave.ts — MAP_WIDTH = 160 · CellChar ganha "D" (bloco escuro),
      "i" (minério industrial), "M" (mineradora), "m" (mina terrestre) ·
      DARK_WALL_HEALTH = 5 · ZONE_COLUMNS = 50 (colunas roxas de cada lado) ·
      CavePlayer.industrial: number · PlayerView.industrial?: number ·
      Miner = { position: Position; since: number } (desde quando junta) ·
      CaveMap.miner?: Position (onde está a mineradora) · Cave.miner?: Miner.
    app/game/blocks.ts (novo) — isBreakable(char): boolean ("#", "D", "i",
      "m") · blocksSight(char): boolean (tudo que não é caminho/bandeira) ·
      zoneAt(map, x): "base" | "meio" · wallHealthAt(map, x, y): number (2
      na base, 5 no meio; o minério segue a zona; a mina vale 5) ·
      viewChar(char): CellChar (a mina "m" vira "D"; o resto igual).
    Todo `=== "#"` das regras (area.ts, melee.ts, cave.ts, projectile.ts,
    line-of-sight.ts) passa a usar isBreakable / blocksSight.
-->

## T-081 — Contrato: blocos novos, mapa 160 × 60 e Picareta com dano 3 [concluida]
- Refs: US-064, AC-212
- Arquivos: app/types/cave.ts, app/game/blocks.ts, app/game/area.ts, app/game/melee.ts, app/game/cave.ts, app/game/projectile.ts, app/game/line-of-sight.ts, app/game/shop.ts, .spec/features/be02-mapa-caverna/spec.md, __tests__/game/map.test.ts, __tests__/game/be19-blocos.test.ts
- Esforço: medio
- Notas: cria o contrato acima. `damageWalls` passa a ler a vida de
  `wallHealthAt` em vez de WALL_HEALTH (que fica como a vida da parede roxa).
  Picareta `damage: 3` e descrição atualizada. `spawnPlayer` começa com
  `industrial: 0`. Reescreve na be02 os critérios AC-010 (160 × 60) e AC-011
  (bolsões maiores perto do spawn), com a nota "Alterado por
  be19-mapa-zonas", e ajusta os testes deles ao novo tamanho. Testes antigos
  que dependem do mapa 100 × 60 só mudam o número, nunca a regra.

## T-082 — Gerador do mapa em zonas [concluida]
- Refs: US-064, US-065, US-066, US-067, AC-210, AC-211, AC-213, AC-215, AC-219, AC-223
- Arquivos: app/game/map.ts, __tests__/game/be19-gerador.test.ts
- Esforço: alto
- Notas: depois de T-081. Ordem: borda → zonas (coluna 51 a 108 vira "D") →
  bases → bolsões (8–16 células a até 20 da bandeira, 2–6 no resto) →
  minério (0,5% das paredes na base, 2% no meio) → mineradora (colunas 61 a
  98, com um caminho vizinho de pelo menos 2 células cavado, para não
  quebrar o AC-011 da be02) → 4 minas a até 3 células dela.
  `generateMap` grava a posição em `CaveMap.miner`; `createCave` (cave.ts,
  fora desta faixa) já recebe o mapa, então a T-083 cria `cave.miner` a
  partir dele. Mesma semente = mesmo mapa.

## T-083 — Regras: minério, mineradora e mina [concluida]
- Refs: US-064, US-065, US-066, US-067, AC-212, AC-216, AC-220, AC-221, AC-225
- Arquivos: app/game/miner.ts, app/game/landmine.ts, app/game/area.ts, app/game/charge.ts, app/game/cave.ts, __tests__/game/be19-regras.test.ts
- Esforço: alto
- Notas: depois de T-081. Quebrar "i" dá 1 de industrial e nenhuma matéria.
  `collectMiner(cave, player, now)` em miner.ts: 1 a cada 10 s desde
  `since`, no máximo 5; o jogador vizinho (4 direções) leva tudo e `since`
  vira `now`; chamada no `move`. `createCave` preenche `cave.miner = { position: map.miner, since: 0 }` quando o mapa tiver mineradora; o relógio começa no primeiro `collectMiner` (since 0 = agora). Quebrar "m" chama `explodeMine` em
  landmine.ts: raio 2, dano 100 em todos (sem atacante), quebra paredes no
  raio sem dar matéria e registra a explosão (reaproveita o contador de
  explosões do charge.ts). Mineradora não quebra (isBreakable falso).

## T-084 — View e barra de status com material industrial [concluida]
- Refs: US-065, US-067, AC-217, AC-224
- Arquivos: app/game/vision.ts, app/components/cave/ammo-status.tsx, app/components/cave/cave-view.tsx, __tests__/game/be19-view.test.ts, __tests__/components/be19-industrial.test.tsx
- Esforço: medio
- Notas: depois de T-081. A view passa cada célula por `viewChar` (a mina vem
  como "D" em `rows` e `sightRows`) e as rachaduras usam isBreakable.
  `PlayerView.industrial` = saldo do jogador. A barra mostra
  "N de material industrial" ao lado da matéria.

## T-085 — Arte: bloco escuro, minério e mineradora [concluida]
- Refs: US-064, US-065, US-066, AC-214, AC-218, AC-222
- Arquivos: app/lib/tile-art.ts, app/lib/tile-knowledge.ts, __tests__/lib/be19-tile-art.test.ts
- Esforço: medio
- Notas: depois de T-081. Paleta própria do bloco escuro (cinza-azulado bem
  escuro, diferente da rocha), minério = pedra da zona com veios
  metálicos alaranjados, mineradora = máquina (corpo metálico com uma
  broca). Cada tipo com `data-kind` próprio, para o teste checar.
