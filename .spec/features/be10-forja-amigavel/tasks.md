# Tasks: Forja mais amigável

> feature: be10-forja-amigavel

<!--
  Status: pendente | em-andamento | concluida
    (atalho: `onp-spec tarefa <feature> <T-xxx> <status>`)
  Ordem: T-043 (forja) antes de T-044 (revelação): as duas mexem na forja.
-->

## T-043 — Forja centralizada, limpa ao enviar e só a barra ao carregar [concluida]
- Refs: US-033, AC-107, AC-108, AC-110, AC-104, AC-045
- Arquivos: app/components/cave/weapon-forge.tsx, __tests__/components/weapon-forge.test.tsx, app/tests/forja-amigavel.spec.ts, app/tests/interface-forja.spec.ts, .spec/features/be09-interface-caverna/spec.md
- Esforço: medio
- Notas: o pedido enviado fica num estado `sent` (rótulo da barra "Criando…")
  e o campo zera; se chegar erro, o texto volta ao campo. Enquanto ocupado,
  só a barra (sem botão nem área de mensagem). Campo + botão centralizados
  (`mx-auto`); erro numa linha fixa, centralizada, abaixo.

## T-044 — Tremor da tela e cartão da arma criada [concluida]
- Refs: US-034, AC-109, AC-111, AC-105
- Arquivos: app/components/cave/forge-reveal.tsx, app/hooks/use-room.ts, app/page.tsx, app/globals.css, app/components/cave/weapon-forge.tsx, __tests__/components/forge-reveal.test.tsx, __tests__/components/weapon-forge.test.tsx, app/tests/forja-revelacao.spec.ts, app/tests/interface-forja.spec.ts
- Esforço: medio
- Notas: use-room guarda o espaço pedido; quando ele fica "pronta" (na hora
  ou ao fim da construção) expõe `revealed: SlotView` + `dismissReveal`, no
  lugar de `forgeMessage`. `ForgeReveal` (cartão com ícone, nome, tipo e
  custo) some em 2,5 s ou ao clicar; a página aplica a animação
  `screen-shake` (0,4 s) enquanto há revelação. Sai a prop `success` da forja.

## T-048 — Explosão de partículas no cartão da arma criada [em-andamento]
- Refs: US-034, AC-120
- Arquivos: app/components/cave/forge-reveal.tsx, app/globals.css, __tests__/components/forge-reveal.test.tsx, app/tests/forja-revelacao.spec.ts
- Esforço: baixo
- Notas: partículas calculadas de forma determinística (ângulo, distância,
  tamanho, cor e atraso por índice), animadas por CSS com `--particle-x/y`,
  como os pedaços da parede (be04).
