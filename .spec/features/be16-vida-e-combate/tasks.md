# Tasks: Vida e combate entre jogadores

> feature: be16-vida-e-combate

<!--
  Status: pendente | em-andamento | concluida
    (atalho: `onp-spec tarefa <feature> <T-xxx> <status>`)
  Ordem: T-066 (contrato + vida no motor) vem primeiro; T-067, T-068 e T-069
  (motor) e T-070/T-071/T-072 (tela) dependem dele.
  Contrato (T-066 cria; as outras NÃO mudam estas assinaturas):
    app/types/cave.ts — MAX_HEALTH = 100 · CavePlayer.health, .dashes,
      .reloadReadyAt · SpriteState.health, .dashes ·
      VisibleProjectile.weapon?: string (nome da arma) ·
      Explosion { id, position, radius, at } · Cave.explosions: Explosion[] ·
      PlayerView.explosions?: { id, x, y, radius }[] (coordenadas da view)
    app/types/weapon.ts — Weapon.playerDamage?: number (dano em jogador; sem
      ele vale `damage`) · Weapon.dash?: number (células do avanço) ·
      Weapon.reloadMs?: number (trava de disparo depois de recarregar)
    app/game/spawn.ts — findSpawn(cave, team, ignoreId?) (saiu de cave.ts)
    app/game/health.ts — playerDamageOf(weapon) · enemyAt(cave, attacker, position) ·
      damagePlayer(cave, attacker, target, amount): "hurt" | "died" | "ally"
      (aliado não leva dano; vida ≤ 0 renasce na base com MAX_HEALTH)
-->

## T-066 — Contrato, vida no motor e catálogo novo [em-andamento]
- Refs: US-051, AC-167, AC-170
- Arquivos: app/types/cave.ts, app/types/weapon.ts, app/game/spawn.ts, app/game/health.ts, app/game/cave.ts, app/game/vision.ts, app/game/shop.ts, __tests__/game/health.test.ts
- Esforço: medio
- Notas: cria o contrato acima. `spawnPlayer` começa com `health: MAX_HEALTH`,
  `dashes: 0`, `reloadReadyAt: -Infinity`. `attack` responde "too-soon"
  enquanto `now < player.reloadReadyAt`. `buildView` põe `health`/`dashes` em
  cada sprite, `weapon` (nome) em cada projétil visível e `explosions` visíveis
  (coordenadas da view). Catálogo (shop.ts): Picareta e Espada
  `playerDamage: 10, dash: 2, max_range: 2` (intervalo 500 / 400 ms); Arco
  `playerDamage: 33.4, cooldown: 300`; Pistola `playerDamage: 25,
  ammo_capacity: 6, cooldown: 500, reloadMs: 200` (ASM-104);
  C4 sem `playerDamage` (ver T-069). Descrições do catálogo atualizadas.
  Ajuste os testes antigos da loja que quebrarem só pelos números novos
  (ex.: 8 → 6 balas), sem enfraquecer o que eles provam.

## T-067 — Dash de Espada e Picareta [em-andamento]
- Refs: US-052, AC-171, AC-172, AC-173, AC-174
- Arquivos: app/game/melee.ts, __tests__/game/dash.test.ts
- Esforço: medio
- Notas: dentro de `strike`, arma com `dash` avança até `dash` células na
  direção da mira arredondada para 45° (8 direções, com diagonal; não passa
  espremido entre duas paredes pela quina), parando antes
  de parede/rocha/bandeira/jogador; `steps` não muda, `dashes += 1`.
  Inimigo colado na frente ao parar leva `playerDamageOf(weapon)` via
  `damagePlayer`; aliado só bloqueia. Parede colada na frente leva o golpe de
  sempre (`breakArea`, hitWall). Golpe automático (`autoHit`) segue sem dash
  (ASM-102). Soco/armas sem dash: o golpe que acha um inimigo no raio o fere
  com `damage` (ASM-100).

## T-068 — Flechas e balas ferem; trava da recarga da pistola [em-andamento]
- Refs: US-053, AC-171, AC-175, AC-176, AC-177, AC-184
- Arquivos: app/game/projectile.ts, app/services/cave-session.ts, app/types/weapon.ts, app/game/shop.ts, __tests__/game/projectile-damage.test.ts
- Esforço: medio
- Notas: em `advance`, célula com inimigo (`enemyAt`) para o projétil e
  aplica `playerDamageOf(weapon)`; aliado é atravessado. `reload(cave, id,
  now)` passa a receber o relógio e, se a arma tem `reloadMs`, põe
  `player.reloadReadyAt = now + reloadMs`. cave-session repassa `now()`.
  Arco (`autoReload`, ASM-105): a carga zerou no disparo → `slot.reloadAt =
  now + reloadMs`; `stepAutoReloads` (no `step()` da sessão) e o próprio
  `fire` terminam a recarga cobrando `ammo_cost`; sem matéria, cancela.

## T-069 — C4 fere por distância, empilha e registra a explosão [em-andamento]
- Refs: US-054, AC-178, AC-179
- Arquivos: app/game/charge.ts, app/services/cave-session.ts, __tests__/game/c4-damage.test.ts
- Esforço: medio
- Notas: `detonate` agrupa os C4 do dono por célula; n = quantos na célula.
  Raio = explosion_radius + (n − 1) (paredes também). Inimigo a distância d
  (maior entre |Δx| e |Δy|, dentro do raio) leva 100 + 20(n − 1) − 20·max(0,
  d − 1) (ASM-096). Cada célula explodida vira um `Explosion` em
  `cave.explosions` (`at = now`); `detonate` passa a receber `now`.
  cave-session: `step()` remove explosões com mais de 600 ms (ASM-101) e
  devolve true quando remove alguma.

## T-070 — Barra de vida no HUD e sobre os bonecos [em-andamento]
- Refs: US-051, AC-168, AC-169
- Arquivos: app/components/cave/health-bar.tsx, app/components/cave/cave-hud.tsx, app/components/cave/player-sprite.tsx, __tests__/components/health-bar.test.tsx
- Esforço: baixo
- Notas: `HealthBar` com `role="progressbar"`, `aria-valuenow` (vida
  arredondada para cima), texto "Vida 67/100" no HUD; versão compacta (sem
  texto) em cima do nome do boneco. Verde > 50, amarelo > 25, vermelho.
  Responsiva: no celular o HUD mostra só a barra e o número.

## T-071 — Animação do tiro da pistola e do dash [em-andamento]
- Refs: US-055, AC-182, AC-183
- Arquivos: app/components/cave/projectile-sprite.tsx, app/components/cave/player-sprite.tsx, app/components/cave/dash-effect.tsx, app/components/cave/weapon-glyph.tsx, app/hooks/use-cave-motion.ts, app/globals.css, __tests__/components/combat-animations.test.tsx
- Esforço: medio
- Notas: projétil com `weapon === "Pistola"` desenha bala com rastro
  luminoso (`data-variant="bala"`); a flecha continua igual. No boneco, golpe
  (`punches` muda) com Pistola mostra clarão na ponta (`data-part="muzzle-flash"`,
  ~80 ms). `dashes` mudou → pose "dash": imagens-fantasma atrás
  (`data-part="dash-trail"`) e corte em arco (`data-part="slash"`), ~200 ms.
  `use-cave-motion`: passo/salto calculado pela diferença de `origin` (até 2
  células desliza; mais é salto), para a câmera acompanhar o dash.

## T-072 — Partículas da explosão e tremor de tela [em-andamento]
- Refs: US-054, AC-180, AC-181
- Arquivos: app/components/cave/explosion-burst.tsx, app/components/cave/cave-world.tsx, app/components/cave/cave-view.tsx, app/globals.css, __tests__/components/explosion.test.tsx
- Esforço: medio
- Notas: `ExplosionBurst` por explosão visível (chave = id): partículas de
  fogo e fumaça (`data-part="explosion-particle"`) espalhando até o raio,
  600 ms, CSS. cave-view: explosão nova a até 5 células do centro (o jogador)
  liga `data-shake` no quadro por ~400 ms (reusa `@keyframes screen-shake`).
