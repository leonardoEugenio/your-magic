# Tasks: Disparo, munição e progresso na forja

> feature: be08-disparo-municao

<!--
  Status: pendente | em-andamento | concluida
    (atalho: `onp-spec tarefa <feature> <T-xxx> <status>`)
  A be09 (outra sessão) reestiliza app/components/cave/* ao mesmo tempo: na
  tela, a be08 só acrescenta componentes e faz mudanças pequenas e localizadas.
-->

## T-028 — Contrato: campos de munição, projétil e mensagens [concluida]
- Refs: US-023, US-024, AC-073, AC-078, AC-082
- Arquivos: app/lib/weapon-fields.ts, app/types/weapon.ts, app/types/cave.ts, app/lib/room-messages.ts, app/game/cave.ts, app/game/forge.ts, app/game/vision.ts, __tests__/game/vision.test.ts, __tests__/components/weapon-bar.test.tsx
- Esforço: medio
- Notas: Campos `ammo_capacity` (0–50, soco 0, ↑, peso 3) e `ammo_cost` (0–50,
  soco 0, ↓, peso 0). `isRanged(weapon)` = tipo diferente de corpo_a_corpo.
  `WeaponSlot.ammo`. `Projectile` (dono, posição, direção, células restantes,
  passo em ms, próximo passo, tipo). `Cave.projectiles`. `SlotView` com
  `ammo`, `ammoCapacity`, `ammoCost` (null para corpo a corpo).
  `PlayerView.projectiles`. Mensagem `reload` e erros `SEM_MATERIA` e
  `CONSTRUCAO_EM_ANDAMENTO`.

## T-029 — Regras da arma: munição dentro dos limites [concluida]
- Refs: US-024, AC-082
- Arquivos: app/game/weapon.ts, __tests__/game/weapon.test.ts, __tests__/services/weapon-generator.test.ts
- Esforço: baixo
- Notas: Arma de distância fica com `ammo_capacity` e `ammo_cost` ≥ 1. O
  esquema enviado à IA ganha os dois campos (vem da tabela).

## T-030 — Motor: projéteis, munição, recarga e uma construção por vez [concluida]
- Refs: US-023, US-024, US-025, US-026, AC-053, AC-073, AC-074, AC-075, AC-076, AC-077, AC-078, AC-079, AC-080, AC-081, AC-085, AC-086
- Arquivos: app/game/projectile.ts, app/game/area.ts, app/game/grid.ts, app/game/melee.ts, __tests__/game/cave-area.test.ts, app/game/cave.ts, app/game/forge.ts, app/game/vision.ts, app/types/cave.ts, __tests__/game/cave-projectile.test.ts, __tests__/game/cave-forge.test.ts
- Esforço: alto
- Notas: `attack` com arma de distância gasta 1 tiro e cria o projétil (sem
  tiro: "no-ammo"). `stepProjectiles(cave, now)` avança cada projétil célula a
  célula: `#` quebra e dá matéria ao dono, qualquer outra célula que não seja
  caminho ou o fim do alcance o removem. `reload(cave, id)`. A arma nasce
  carregada. `addForgedWeapon` recusa com arma em construção. A view leva os
  projéteis visíveis e a munição dos espaços. `breakArea(cave, owner, ponto,
  direção, arma)` em area.ts: quadrado do impacto (se uma parede foi atingida)
  + área da explosão (se ligada), 1 ponto de matéria por parede; usada pelo
  golpe na hora e pelo projétil onde ele parar.

## T-031 — Servidor: relógio do jogo, recarga e recusa de nova construção [concluida]
- Refs: US-023, US-024, US-025, US-026, AC-053, AC-074, AC-076, AC-080, AC-081, AC-087
- Arquivos: app/services/cave-session.ts, app/services/room-socket.ts, app/services/weapon-generator.ts, __tests__/services/projectile-socket.test.ts, __tests__/services/forge-socket.test.ts, __tests__/services/weapon-generator.test.ts
- Esforço: medio
- Notas: Depende de T-030. `step()` na sessão avança os projéteis; o socket
  chama a cada 50 ms (`setInterval`, parado quando o servidor fecha) e reenvia
  as views quando algo mudou. Mensagem `reload`. `forgeWeapon` recusa com arma
  em construção sem chamar a IA. A IA falsa gera arma de distância com munição
  quando o prompt tem "arco", e "picareta"/"bazuca" ganham raio de impacto 2 /
  explosão de raio 2. As instruções do Gemini explicam raio em células.

## T-032 — Tela: projétil, munição, tecla R e progresso na forja [concluida]
- Refs: US-023, US-024, US-025, AC-045, AC-076, AC-077, AC-078, AC-079, AC-081, AC-083, AC-084
- Arquivos: app/components/cave/projectile-sprite.tsx, app/components/cave/forge-progress.tsx, app/components/cave/ammo-status.tsx, app/components/cave/cave-view.tsx, app/components/cave/weapon-bar.tsx, app/components/cave/weapon-forge.tsx, app/hooks/use-move-keys.ts, app/hooks/use-room.ts, app/page.tsx, __tests__/components/projectile-sprite.test.tsx, __tests__/components/forge-progress.test.tsx, __tests__/components/ammo-status.test.tsx, __tests__/components/weapon-forge.test.tsx, .spec/features/be05-armas-ia/spec.md
- Esforço: alto
- Notas: Componentes novos; nos existentes, só mudanças pequenas (a be09
  reestiliza tudo). R envia `reload`. Aviso "Sem munição — aperte R (N pontos
  de matéria)" com a arma de distância vazia selecionada.

## T-033 — E2E do disparo, da munição e da forja [concluida]
- Refs: US-023, US-024, US-025, US-026, AC-045, AC-073, AC-074, AC-078, AC-079, AC-080, AC-083, AC-084, AC-085
- Arquivos: app/tests/disparo.spec.ts, app/tests/forja.spec.ts, app/services/weapon-generator.ts, app/components/cave/ammo-status.tsx
- Esforço: medio
- Notas: Depende de T-031 e T-032. IA falsa: "arco" vira arma de distância.
