# Tasks: Be13 desempenho sombra

> feature: be13-desempenho-sombra

<!--
  Como ler este arquivo (o formato é verificado por `onp-spec audit`):
  - T-xxx = tarefa (código de rastreio, único no projeto inteiro).
  - Toda tarefa referencia em `Refs:` pelo menos uma história de usuário
    (US-xxx) ou critério de aceite (AC-xxx).
  - Toda tarefa lista os arquivos que cria/altera em `Arquivos:` — capriche:
    é o que decide o que `onp-spec plano` roda em PARALELO (arquivos
    disjuntos) e o que roda em sequência.
  - Campos opcionais por tarefa, usados pelo plano de execução:
    `- Modelo: claude-sonnet-5` e `- Esforço: alto` (baixo|medio|alto|xalto|max).
  - Uma tarefa só pode virar [concluida] quando os critérios de aceite dela
    tiverem prova PASS registrada por `onp-spec verify`.
  Status: pendente | em-andamento | concluida
    (atalho: `onp-spec tarefa <feature> <T-xxx> <status>`)
-->

## T-050 — Caverna redesenha só o que mudou [concluida]
- Refs: US-041, AC-129, AC-130, AC-131
- Arquivos: app/components/cave/cave-view.tsx, app/hooks/use-cave-motion.ts, app/lib/explored.ts, __tests__/features/be13-desempenho.test.tsx
- Esforço: medio
- Notas: a mira fica num componente próprio dentro do mundo; o resto (memória,
  janela, luz) vira um componente memorizado que não recebe a mira. Cada bloco
  recebe só valores simples (tipo, x/y do mapa, bordas, rachadura) e é
  memorizado. `rememberView` devolve a mesma memória quando a view não traz
  célula nova. `will-change: transform` no mundo que desliza.

## T-051 — Sombra liga/desliga no HUD, salva no navegador [concluida]
- Refs: US-042, AC-132, AC-133, AC-134, AC-135
- Arquivos: app/hooks/use-shadow-setting.ts, app/components/cave/cave-hud.tsx, app/components/cave/hud-icons.tsx, app/components/cave/cave-view.tsx, __tests__/features/be13-sombra.test.tsx
- Esforço: baixo
- Notas: depende da T-050 (mexe no mesmo cave-view). `CaveView` ganha a prop
  `shadow`; desligada, não desenha a camada de luz e as células lembradas
  ficam com opacidade 1. A página liga o hook ao HUD e à caverna.

## T-057 — Câmera contínua: blocos presos ao mapa, só a câmera desliza [concluida]
- Refs: US-046, AC-149, AC-150, AC-151, AC-130, AC-038
- Arquivos: app/components/cave/cave-world.tsx, app/components/cave/known-tile.tsx, app/components/cave/cave-light-layer.tsx, app/components/cave/cave-view.tsx, app/hooks/use-cave-motion.ts, __tests__/features/be13-desempenho.test.tsx, __tests__/features/be13-camera.test.tsx, app/tests/be13-camera.spec.ts, app/tests/animacoes-caverna.spec.ts, app/tests/self-on-cell.ts, app/tests/forja.spec.ts, app/tests/caverna.spec.ts, app/tests/controles.spec.ts, app/tests/golpe-automatico.spec.ts, app/tests/interface-visao.spec.ts
- Esforço: alto
- Notas: pedido depois de testar a T-050: ainda travava ao andar. As células
  ficam na posição do mapa (chave = célula do mapa) e a câmera é um único
  `transform` com `transition: transform 100ms linear` — passo novo no meio do
  deslize segue da posição atual. O boneco do jogador, a mira e a sombra ficam
  presos à tela. Outros jogadores deslizam com a mesma transição. Salto de mais
  de uma célula não desliza.
