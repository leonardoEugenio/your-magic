# Tasks: Informações na tela (HUD)

> feature: be44-hud-informacoes

## T-175 — Pixel art: placar, balão de ajuda, roda de construção e ícone de menu [concluida]
- Refs: US-144, US-145, US-146, US-147, AC-433, AC-439, AC-441
- Arquivos: .claude/skills/pixel-art/arte/hud/interface.mjs, public/sprites/hud/placar.png, public/sprites/hud/placar.json, public/sprites/hud/balao.png, public/sprites/hud/balao.json, public/sprites/hud/construcao.png, public/sprites/hud/construcao.json, public/sprites/hud/roda.png, public/sprites/hud/roda.json, public/sprites/hud/topo.png, public/sprites/hud/topo.json, app/lib/sprites.ts, __tests__/lib/be44-folhas-hud.test.ts
- Modelo: opus
- Esforço: alto
- Notas: gerado com a skill pixel-art (cópia em .claude/skills/pixel-art/prontos/hud). As folhas entram no SHEETS de app/lib/sprites.ts; o ItemIcon (com `sheet`) estica qualquer quadro para caber na caixa, então as molduras em 3 partes usam ele.

## T-176 — Só a munição da arma da mão, e vida/munição na largura da barra de itens [concluida]
- Refs: US-143, AC-430, AC-431, AC-432
- Arquivos: app/components/cave/status-bars.tsx, app/components/cave/weapon-bar.tsx, app/page.tsx, __tests__/components/be44-municao-da-mao.test.tsx, __tests__/components/be23-barras.test.tsx, app/tests/be44-hud.spec.ts
- Modelo: opus
- Esforço: medio
- Notas: no StatusBars, troque o AmmoStock (três contadores) por um único item antes da barra de munição: arma de distância → `ItemIcon frame="municao-<tipo>"` + quantidade que leva (`reserve`), com `data-reserve=<tipo>`; corpo a corpo/soco → o mesmo ícone da barra de armas (exporte/reuse `SlotIcon` de weapon-bar.tsx; soco = punho), com `data-hand-weapon=<nome>`. O ícone genérico `municao-icone` da barra sai. Para a largura (AC-432): no rodapé do page.tsx, envolva StatusBars + WeaponBar num contêiner `w-fit max-w-full flex-col` e tire o `max-w-xl` do StatusBars (ele fica `w-full`), assim a faixa estica até a largura da fileira de itens. O E2E (app/tests/be44-hud.spec.ts) compara os boundingBox de `[data-hud=status-bars]` e da fileira da WeaponBar (dê a ela `data-hud="weapon-row"`), ±2 px nas duas pontas. Ajuste o be23-barras.test.tsx que esperava os três contadores. Na faixa (worktree com node_modules em symlink) rode só o Jest: o Playwright/Turbopack não sobe lá; o E2E roda no gate final, na pasta principal.

## T-177 — Placar em pixel art que comemora o ponto [concluida]
- Refs: US-144, AC-433, AC-434
- Arquivos: app/components/cave/score-board.tsx, app/components/cave/item-icon.tsx, .claude/skills/pixel-art/arte/hud/placar.mjs, app/globals.css, __tests__/components/be44-placar.test.tsx, __tests__/components/be42-placar.test.tsx
- Modelo: opus
- Esforço: medio
- Notas: depende da T-175 (já concluída: `SHEETS.hudPlacar` em app/lib/sprites.ts). Monte o placar com `ItemIcon` + `sheet={SHEETS.hudPlacar}`: fundo em 3 partes (`placa-esq` 6 px, `placa-meio` esticado, `placa-dir` 6 px; altura 22 px da arte × 2 = 44 px de tela), bandeira-vermelho, dígitos (`digito-N`, 12×17 × 2), `vezes`, dígitos, bandeira-azul, e "vence com N" pequeno ao lado (texto HTML). Cada lado tem `data-side=<time>`. Animação (AC-434): guarde o placar anterior (useRef); quando o número de um time sobe, marque `data-scored=<time>` nesse lado por 1200 ms (setTimeout) e mostre um `+1` (`mais` + `digito-1`) subindo e as `estrela` piscando; keyframes `score-pop` e `score-plus` em app/globals.css (respeite prefers-reduced-motion). Não anima na primeira renderização. Teste com jest fake timers. Ajuste o be42-placar.test.tsx se ele esperava o texto antigo (o aria-label continua igual).

## T-178 — Topo novo e menu do jogo (Esc ou ícone) [concluida]
- Refs: US-145, AC-435, AC-436, AC-437, AC-438
- Arquivos: app/components/cave/cave-hud.tsx, app/components/cave/score-board.tsx, app/tests/be44-hud.spec.ts, app/components/cave/perf-stats.tsx, app/components/cave/game-menu.tsx, app/hooks/use-game-menu.ts, app/components/cave/cave-view.tsx, app/page.tsx, __tests__/components/be44-topo-menu.test.tsx, app/tests/interface-hud.spec.ts, app/tests/sala.spec.ts, app/tests/controles.spec.ts, app/tests/be22-tiro-na-sombra.spec.ts
- Modelo: opus
- Esforço: alto
- Notas: depende da T-175 (`SHEETS.hudTopo`: `menu`, `fechar`). Topo (cave-hud.tsx) em 3 colunas, como a imagem do usuário, no estilo do jogo (pedra roxa, borda de 2–4 px, sem arredondado de app moderno): esquerda = pílula com FPS (verde/âmbar/vermelho) e ping (mova o PerfStats do cave-view para o topo, com `data-perf-stats` mantido, sem `absolute`); meio = pílula com materiais | material industrial e a seta para a bandeira inimiga (ASM-307); direita = botão quadrado com o ícone `menu` (aria-label "Menu", aria-expanded). Novo `game-menu.tsx`: modal com `ShopFrame label="Menu"` (reaproveita a moldura da loja), botões grandes "Cheats" (só fora de produção), "Trocar de time", "Sair da sala" e o botão fechar (ícone `fechar`). Novo hook `use-game-menu.ts`: Esc abre/fecha o menu só quando `blocked` é falso (loja, inventário, mapa, times, cheats ou modo construção abertos → Esc não abre, AC-438); com o menu aberto as teclas do jogo param (passe `menu.open` para os bloqueios do useMoveKeys/useInventory/useMapToggle no page.tsx). Ações: Cheats → setCheatsOpen(true); Trocar de time → setTeamsOpen(true); Sair da sala → rooms.leaveRoom(). Cada ação fecha o menu. Os E2E antigos que clicavam "Trocar de time"/"Cheats" no topo passam a abrir o menu (botão "Menu") antes; o AC-106 de interface-hud.spec.ts passa a checar o botão dentro do menu.

## T-179 — Balões de ajuda em cima do que se vai usar [concluida]
- Refs: US-146, AC-439, AC-440
- Arquivos: app/game/warehouse.ts, app/game/turret.ts, app/types/resources.ts, app/types/turret.ts, app/components/cave/help-balloon.tsx, app/components/cave/help-hints.tsx, app/components/cave/interact-hint.tsx, app/components/cave/heal-hint.tsx, app/components/cave/turret-reload-hint.tsx, app/components/cave/cave-view.tsx, __tests__/game/be44-posicao-convites.test.ts, __tests__/components/be44-balao-ajuda.test.tsx, __tests__/lib/be40-pocoes-tela.test.tsx
- Modelo: opus
- Esforço: alto
- Notas: depende da T-175 (`SHEETS.hudBalao`). Servidor (funções puras, app/game): `warehouseView` passa a trazer `at` (célula do mapa do armazém, `warehouse.at`) em WarehouseView (app/types/resources.ts); `turretReloadView` traz `at` (a célula da torreta, de `nearestOwnTurret`) em TurretReloadView (app/types/turret.ts). Tela: novo `help-balloon.tsx` = balão de pergaminho (`balao-esq`/`balao-meio`/`balao-dir`, 20 px × 2 de altura, `balao-rabo` embaixo apontando para o alvo) com a tecla (`tecla`, com a letra "F" em HTML por cima) e o texto (escuro, negrito, 14–16 px), quicando de leve (keyframe em globals.css). Ele vai dentro do CameraLayer (children, coordenadas do mapa, como o BaseRing), centrado em x da célula alvo e com a base 1 célula acima dela. Alvos: loja = `house.shop` da casa do próprio time (`view.houses`); armazém = `view.warehouse.at`; torreta = `view.turretReload.at`; aliado = o `at` (ou origin + x/y) do jogador em `view.players` com o username do `healHint` (ASM-311). Os textos continuam os de hoje (healHintText, turretReloadText, hintText do interact-hint) e a mesma prioridade (cura > torreta > loja/armazém); os componentes InteractHint/HealHint/TurretReloadHint deixam de ser a faixa fixa embaixo do boneco (`data-hud` mantido no balão para os testes). Ajuste o be40-pocoes-tela.test.tsx se ele dependia da faixa.

## T-180 — Roda de construção com C [concluida]
- Refs: US-147, AC-441, AC-442, AC-443, AC-444, AC-445
- Arquivos: app/hooks/use-build-mode.ts, app/components/cave/build-overlay.tsx, app/components/cave/build-wheel.tsx, .claude/skills/gerar-audio/biblioteca/aprovados.json, __tests__/lib/be39-torreta-tela.test.tsx, app/components/cave/cave-view.tsx, app/types/sound.ts, app/lib/sound-catalog.ts, public/sounds/espada-corta-ar-v2.wav, public/sounds/clique-mineradora-v1.wav, app/page.tsx, __tests__/components/be44-roda-construcao.test.tsx
- Modelo: opus
- Esforço: alto
- Notas: depende da T-175 (`SHEETS.hudRoda` e `SHEETS.hudConstrucao`). Sons: copie `.claude/skills/gerar-audio/biblioteca/socos-impactos/espada-corta-ar/originais/espada-corta-ar-v2.wav` e `.claude/skills/gerar-audio/biblioteca/maquinas/clique-mineradora/originais/clique-mineradora-v1.wav` para public/sounds (em mono, como os outros: `ffmpeg -ac 1`), meça o rmsDb (ffmpeg volumedetect, mean_volume) e crie as chaves locais `roda-fecha` e `roda-escolhe` em LOCAL_SOUNDS (app/types/sound.ts) e no SOUND_CATALOG (pan 0, volume que deixe os dois dentro da regra de 15 dB do catálogo já testada; toque com playLocalSound). Roda (`build-wheel.tsx`): disco `roda` (120 px × 3 = 360 px de tela, no centro da tela, fixed, z-30), as peças de MENU_BUILD_TYPES em círculo (casa `slot`/`slot-ativo` na peça atual, com ícone: muro/portao da folha do time `buildingSheet(team)`, torre de `towerSheet(team)`, torreta do itens), número, nome e preço (vermelho se o armazém não paga); no meio o botão `centro` (X) com o chip "C" (aria-label "Sair do modo construção"); embaixo o texto "Esquerdo: construir · Direito: remover · C: sair ou trocar" (ASM-306, mais "R: girar a torre" quando a peça é a torre) e o estoque do armazém (ou o aviso de sem armazém). Hook (`use-build-mode.ts`): estado `wheelOpen`; C keydown (sem repeat) abre a roda e guarda a hora e se o modo já estava ligado; keyup de C antes de 250 ms sem ter escolhido, com o modo ligado antes → fecha a roda e desliga o modo (toca roda-fecha); C de novo com a roda aberta → fecha (roda-fecha). Escolher (clique ou 1..N com a roda aberta) → setItem, active=true, fecha a roda, toca roda-escolhe. X do centro e Esc → fecha a roda e desliga o modo (roda-fecha). Com o modo ligado e a roda fechada, 1..9 de um espaço com item (passe `slots` = view.slots ao hook) desliga o modo e deixa o evento seguir para a troca de arma; espaço vazio não desliga (AC-444). Com a roda aberta, o clique no mundo não constrói nem ataca. Enquanto o modo está ligado e a roda fechada, mostre só uma etiqueta pequena embaixo (peça atual + o mesmo texto de ajuda), no lugar da BuildBar comprida; a PlacingBar do armazém continua igual. Testes de componente/hook com @testing-library e jest fake timers (mock de playLocalSound).

## T-181 — Tabela de jogadores: servidor conta e menu mostra [concluida]
- Refs: US-148, AC-446, AC-447, AC-448
- Arquivos: app/game/roster.ts, app/game/health.ts, app/game/projectile.ts, app/game/ctf.ts, app/game/vision.ts, app/types/cave.ts, app/services/cave-session.ts, app/services/room-socket.ts, app/lib/room-messages.ts, app/lib/net-stats.ts, app/components/cave/roster-table.tsx, app/components/cave/game-menu.tsx, app/page.tsx, __tests__/game/be44-tabela-jogadores.test.ts, __tests__/components/be44-tabela-menu.test.tsx
- Modelo: opus
- Esforço: medio
- Notas: servidor (abates, mortes, capturas por jogador; ping que o navegador informa) e a tabela Nome | Time | Abates | Mortes | Capturas | Ping no menu do Esc, ao lado dos botões (embaixo em tela estreita).

## T-182 — Textos de ajuda e de evento em destaque, como o aviso da bandeira [concluida]
- Refs: US-146, AC-449
- Arquivos: app/components/cave/highlight.tsx, app/components/cave/status-bars.tsx, app/components/cave/flag-arrow.tsx, app/components/cave/miner-timer.tsx, app/globals.css, __tests__/components/be44-balao-ajuda.test.tsx
- Modelo: opus
- Esforço: medio
- Notas: depois da T-179 (o balão). Letra ≥ 18 px em negrito com sombra, moldura grossa dourada (ação) ou vermelha (falta/perigo) com brilho, quique na entrada e pulsar leve; tecla F/R como tecla dourada.

## T-183 — Ícone da torreta na roda e card da peça escolhida [concluida]
- Refs: US-147, AC-450, AC-451
- Arquivos: .claude/skills/pixel-art/arte/hud/interface.mjs, public/sprites/hud/construcao.png, public/sprites/hud/construcao.json, app/components/cave/build-wheel.tsx, app/components/cave/build-card.tsx, app/components/cave/build-overlay.tsx, app/components/cave/cave-view.tsx, __tests__/lib/be39-torreta-tela.test.tsx, __tests__/components/be44-card-construcao.test.tsx
- Modelo: opus
- Esforço: medio
- Notas: pedido do usuário depois da T-180. Torreta da roda desenhada na skill pixel-art (quadros torreta-vermelho/azul em hud/construcao). Com o modo ligado e a roda fechada, o card substitui a etiqueta pequena.

## T-184 — F liga a mineradora e pega a bandeira; balão do G no boneco [concluida]
- Refs: US-149, AC-452, AC-453, AC-454, AC-455
- Arquivos: app/game/ctf.ts, app/game/battery-dock.ts, app/game/cave.ts, app/game/vision.ts, app/types/cave.ts, app/services/cave-session.ts, app/services/game-messages.ts, app/lib/f-key.ts, app/components/cave/help-hints.tsx, app/components/cave/highlight.tsx, app/components/cave/cave-view.tsx, __tests__/game/be44-tecla-f.test.ts, __tests__/components/be44-balao-ajuda.test.tsx, __tests__/lib/be40-pocoes-tela.test.tsx, __tests__/game/be44-tabela-jogadores.test.ts
- Modelo: opus
- Esforço: medio
- Notas: pedido do usuário. Sem mexer em app/game/miner.ts (outra sessão está nele): a busca da bateria no inventário e o encaixe pelo F ficam em battery-dock.ts, que chama placeBattery.

## T-185 — Balão da bandeira no boneco e avisos abaixo do placar [concluida]
- Refs: US-144, US-149, AC-454, AC-456
- Arquivos: app/components/cave/help-balloon.tsx, app/components/cave/help-hints.tsx, app/components/cave/item-icon.tsx, app/components/cave/game-alert.tsx, app/page.tsx, app/globals.css, __tests__/components/be44-balao-ajuda.test.tsx, __tests__/components/be44-avisos-abaixo-placar.test.tsx
- Modelo: opus
- Esforço: baixo
- Notas: pedidos do usuário. O balão passou a ser fatiado em 9 (cresce em várias linhas sem deformar os cantos) e tem o tamanho pequeno; a faixa da bandeira embaixo da área do jogo (flag-status.tsx) saiu.
