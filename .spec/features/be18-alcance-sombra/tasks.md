# Tasks: Be18 alcance sombra

> feature: be18-alcance-sombra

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

## T-001 — Ampliar o raio de visão e cobrir com testes [concluida]
- Refs: US-063, AC-206, AC-207
- Arquivos: app/types/cave.ts, __tests__/game/vision.test.ts, __tests__/lib/cave-light.test.ts, __tests__/game/be17-luz.test.ts, __tests__/game/c4.test.ts, app/tests/interface-tela.spec.ts, app/tests/caverna.spec.ts, app/tests/forja-revelacao.spec.ts, app/tests/animacoes.spec.ts, app/tests/disparo.spec.ts, app/tests/golpe-automatico.spec.ts, app/tests/animacoes-caverna.spec.ts, app/tests/controles.spec.ts, app/tests/forja.spec.ts
- Notas: A janela passa a ter 21 × 19 células para acomodar nove células de visão em todas as direções; linha de visão continua bloqueando paredes.

## T-080 — Estender a luz pela memória de corredores retos [em-andamento]
- Refs: US-063, AC-208, AC-209
- Arquivos: app/lib/cave-light.ts, app/lib/light-map.ts, app/lib/tile-knowledge.ts, app/lib/cave-scene.ts, __tests__/lib/corridor-light.test.ts
- Notas: Iluminar até 22 células em corredores conhecidos, sem abrir a visão do servidor nem clarear terreno desconhecido.
