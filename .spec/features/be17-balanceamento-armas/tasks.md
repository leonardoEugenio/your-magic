# Tasks: Balanceamento das armas

> feature: be17-balanceamento-armas

<!--
  Status: pendente | em-andamento | concluida
    (atalho: `onp-spec tarefa <feature> <T-xxx> <status>`)
  Ordem: T-073 (contrato + catálogo) vem primeiro; as outras dependem dele e
  têm arquivos disjuntos entre si.
  Contrato (T-073 cria; as outras NÃO mudam estas assinaturas):
    app/types/weapon.ts — Weapon.dashWidth?: number (largura da faixa de dano
      do dash, em células; sem ele = 1) · Weapon.digArea?: { width: number;
      depth: number } (área quebrada à frente num golpe) · Weapon.matterCap?:
      number (pontos de matéria máximos por golpe)
    app/types/cave.ts — Projectile.from: Position (onde o tiro saiu) ·
      VisibleProjectile.id: number · PlayerView.lit?: Position[] (células
      iluminadas e visíveis, em coordenadas da view)
    app/game/slide.ts — snapStep(angle): Position (8 direções) ·
      canStepTo(cave, from, step): boolean (destino é caminho sem ninguém e
      não passa espremido pela quina) · slide(cave, player, step, cells):
      number (anda até `cells` células, devolve quantas andou; atualiza
      position e exact). Saem de melee.ts (dashStep, canDashTo, someoneAt).
    app/game/area.ts — damageWalls(cave, owner, cells, weapon, matterCap?):
      number (tira o dano da arma das paredes nas células, cada uma uma vez;
      dá matéria até matterCap; devolve quantas quebraram). breakArea passa a
      usá-la.
-->

## T-073 — Contrato, catálogo novo e números da Pistola e do Arco [concluida]
- Refs: US-060, US-061, AC-197, AC-198, AC-200
- Arquivos: app/types/weapon.ts, app/types/cave.ts, app/game/slide.ts, app/game/melee.ts, app/game/area.ts, app/game/projectile.ts, app/game/vision.ts, app/game/shop.ts, .spec/features/be14-loja-de-armas/spec.md, .spec/features/be16-vida-e-combate/spec.md, __tests__/game/shop.test.ts, __tests__/game/be17-pistola-arco.test.ts
- Esforço: medio
- Notas: cria o contrato acima (melee.ts só passa a importar de slide.ts;
  projectile.ts só grava `from` no `fire`; vision.ts só preenche
  `VisibleProjectile.id`). Catálogo (shop.ts): Espada
  `impact_radius: 0, dashWidth: 3`; Picareta sem `dash`, `playerDamage: 15`,
  `max_range: 1`, `digArea: { width: 4, depth: 4 }`, `matterCap: 4`;
  Pistola `cooldown: 150, reloadMs: 600`; Arco `reloadMs: 300`. Descrições
  atualizadas. Reescreve na be16 os critérios com números antigos (AC-174,
  AC-177, AC-184) para os novos (ASM-117). Testes antigos que quebrarem só
  pelos números novos são ajustados sem enfraquecer o que provam.

## T-074 — Espada com faixa de 3 e Picareta que cava 4×4 [concluida]
- Refs: US-058, US-059, AC-190, AC-191, AC-192, AC-193, AC-194, AC-195, AC-196
- Arquivos: app/game/melee.ts, __tests__/game/be17-espada-picareta.test.ts
- Esforço: alto
- Notas: dash com `dashWidth`: fere cada inimigo da célula da frente e das
  vizinhas perpendiculares (ASM-108); parede da frente leva o golpe com
  `impact_radius` 0. Arma com `digArea`: sem dash; inimigo colado na mira
  leva `playerDamageOf` e o golpe para; senão `damageWalls` nas células da
  área (ASM-110) com `matterCap`. `autoHit` com `digArea` usa a mesma área
  (ASM-111).

## T-075 — C4 empurra quem sobrevive [concluida]
- Refs: US-062, AC-201, AC-202, AC-203
- Arquivos: app/game/charge.ts, __tests__/game/be17-c4-empurrao.test.ts
- Esforço: medio
- Notas: o dono também leva o dano da distância (ASM-120, pedido do usuário:
  "a explosão deve dar dano em quem acionou"); aliados não. Em `detonate`, depois do dano, cada jogador no raio que não morreu
  (inimigo "hurt", dono e aliados "ally") é empurrado com `slide` 3 células na
  direção do centro até ele (`snapStep`); no centro, na direção da mira
  (ASM-115). Empurra do mais longe para o mais perto, para ninguém bloquear
  quem vem atrás.

## T-076 — Luz do tiro e da explosão na visão do servidor [concluida]
- Refs: US-056, US-062, AC-185, AC-186, AC-187, AC-204
- Arquivos: app/game/vision.ts, __tests__/game/be17-luz.test.ts
- Esforço: alto
- Notas: células acesas = 3×3 em volta de cada projétil + rastro das até 3
  células já percorridas (a partir de `from`) e, para cada explosão, as
  células a até raio + 1 do centro (ASM-106, ASM-116). Na view, célula da
  janela é visível se já era, ou se está acesa e há linha de visão sem limite
  de raio (ASM-107). `lit` lista as acesas visíveis.

## T-077 — Tela clareia as células iluminadas [concluida]
- Refs: US-056, AC-188
- Arquivos: app/lib/light-map.ts, app/lib/cave-light.ts, app/lib/cave-scene.ts, __tests__/lib/be17-light-map.test.ts
- Esforço: medio
- Notas: `lightAlphas` recebe também quais células estão acesas; célula acesa
  fica com escuridão ≤ 0,2 mesmo fora do raio. cave-scene passa `view.lit`.

## T-078 — Animação do tiro e partículas da explosão [concluida]
- Refs: US-057, US-062, AC-189, AC-205
- Arquivos: app/components/cave/projectile-sprite.tsx, app/components/cave/camera-layer.tsx, app/components/cave/explosion-burst.tsx, app/globals.css, __tests__/components/be17-animacoes.test.tsx
- Esforço: medio
- Notas: projétil com chave pelo `id` (mesmo elemento entre views) e
  transição linear de left/top; brilho (`data-part="projectile-glow"`) e
  rastro mais longo; flecha também ganha brilho. Explosão: ≥ 40 partículas
  (fogo, fumaça, pedrinhas `data-kind="rock"`), tudo some em < 1 s.

## T-079 — Segurar o mouse ataca sem parar [concluida]
- Refs: US-060, AC-199
- Arquivos: app/components/cave/cave-view.tsx, app/hooks/use-move-keys.ts, __tests__/components/be17-mouse-segurado.test.tsx
- Esforço: baixo
- Notas: mousedown (botão principal) no quadro do jogo começa a repetir
  `onAttack` com a mira atual (mesmo ritmo de repetição do Espaço); mouseup,
  mouseleave e blur da janela param (ASM-113). O clique simples continua
  atacando uma vez (sem ataque duplo no mousedown + click).

## T-080 — Testes da loja no servidor com o movimento livre; C4 plantado aparece na hora [concluida]
- Refs: US-062, AC-146
- Arquivos: app/services/cave-session.ts, __tests__/services/shop-socket.test.ts
- Esforço: baixo
- Notas: os testes da loja mandavam `move` no formato antigo (`direction`),
  recusado desde o movimento livre (be15); agora mandam `{ dx, dy, seq }` um
  passo por vez até juntar a matéria. Bug achado no caminho: plantar o C4 não
  mandava view nova (o C4 só aparecia na próxima ação); `attack` da sessão
  passa a contar "planted" como mudança visível.

## T-081 — O próprio tiro nunca some na sombra [concluida]
- Refs: US-056, AC-210
- Arquivos: app/game/vision.ts, __tests__/game/be17-tiro-proprio.test.ts
- Esforço: baixo
- Notas: em `buildView`, o projétil do próprio jogador entra na view sempre
  que cai na janela; o dos outros, só em célula visível (luz + linha de
  visão). A célula do projétil passa a ser `Math.round` (o centro da célula é
  o inteiro), como no resto do motor.
