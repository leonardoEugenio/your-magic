# Tasks: Animações do boneco e da caverna

> feature: be04-animacoes-boneco

<!--
  Status: pendente | em-andamento | concluida
    (atalho: `onp-spec tarefa <feature> <T-xxx> <status>`)
-->

## T-014 — Boneco: desenho por direção, ciclo de caminhada e soco vai e volta [concluida]
- Refs: US-012, US-013, US-014, AC-033, AC-034, AC-035, AC-039, AC-040, AC-042
- Arquivos: app/components/cave/player-sprite.tsx, app/components/cave/sprite-face.tsx, app/globals.css, app/tests/boneco.spec.ts, app/tests/animacoes.spec.ts
- Esforço: medio
- Notas: Keyframes CSS em globals.css (pernas, balanço, soco por direção via
  variáveis CSS). Atualiza os E2E de be03 (AC-033/034/035) para o desenho novo.

## T-015 — Caverna: deslize a cada passo e parede em pedaços [concluida]
- Refs: US-012, US-013, AC-038, AC-041
- Arquivos: app/components/cave/cave-view.tsx, app/hooks/use-cave-motion.ts, app/components/cave/wall-debris.tsx, app/globals.css, app/tests/animacoes-caverna.spec.ts
- Esforço: medio
- Notas: Deslize com Web Animations API na grade e o inverso no próprio
  boneco (fica parado no centro sem mudar o DOM). Destroços: compara as linhas
  da view anterior com a atual (compensando o passo dado) e marca as células
  que eram parede e viraram caminho.
