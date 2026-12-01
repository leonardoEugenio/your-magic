# Tasks: Informações na tela (HUD)

> feature: be44-hud-informacoes

## T-175 — Pixel art: placar, balão de ajuda, roda de construção e ícone de menu [concluida]
- Refs: US-144, US-145, US-146, US-147, AC-433, AC-439, AC-441
- Arquivos: .claude/skills/pixel-art/arte/hud/interface.mjs, public/sprites/hud/placar.png, public/sprites/hud/placar.json, public/sprites/hud/balao.png, public/sprites/hud/balao.json, public/sprites/hud/construcao.png, public/sprites/hud/construcao.json, public/sprites/hud/roda.png, public/sprites/hud/roda.json, public/sprites/hud/topo.png, public/sprites/hud/topo.json, app/lib/sprites.ts, __tests__/lib/be44-folhas-hud.test.ts
- Modelo: opus
- Esforço: alto
- Notas: gerado com a skill pixel-art (cópia em .claude/skills/pixel-art/prontos/hud). As folhas entram no SHEETS de app/lib/sprites.ts; o ItemIcon (com `sheet`) estica qualquer quadro para caber na caixa, então as molduras em 3 partes usam ele.

## T-176 — Só a munição da arma da mão, e vida/munição na largura da barra de itens [pendente]
- Refs: US-143, AC-430, AC-431, AC-432
- Arquivos: app/components/cave/status-bars.tsx, app/components/cave/weapon-bar.tsx, app/page.tsx, __tests__/components/be44-municao-da-mao.test.tsx, __tests__/components/be23-barras.test.tsx, app/tests/be44-hud.spec.ts
- Modelo: opus
- Esforço: medio

## T-177 — Placar em pixel art que comemora o ponto [pendente]
- Refs: US-144, AC-433, AC-434
- Arquivos: app/components/cave/score-board.tsx, app/globals.css, __tests__/components/be44-placar.test.tsx, __tests__/components/be42-placar.test.tsx
- Modelo: opus
- Esforço: medio
- Notas: depende da T-175.

## T-178 — Topo novo e menu do jogo (Esc ou ícone) [pendente]
- Refs: US-145, AC-435, AC-436, AC-437, AC-438
- Arquivos: app/components/cave/cave-hud.tsx, app/components/cave/perf-stats.tsx, app/components/cave/game-menu.tsx, app/hooks/use-game-menu.ts, app/components/cave/cave-view.tsx, app/page.tsx, __tests__/components/be44-topo-menu.test.tsx, app/tests/interface-hud.spec.ts, app/tests/sala.spec.ts, app/tests/controles.spec.ts, app/tests/be22-tiro-na-sombra.spec.ts
- Modelo: opus
- Esforço: alto
- Notas: depende da T-175 (ícone do menu). Os E2E antigos que clicavam "Trocar de time"/"Cheats" no topo passam a abrir o menu antes.

## T-179 — Balões de ajuda em cima do que se vai usar [pendente]
- Refs: US-146, AC-439, AC-440
- Arquivos: app/game/warehouse.ts, app/game/turret.ts, app/types/resources.ts, app/types/turret.ts, app/components/cave/help-balloon.tsx, app/components/cave/interact-hint.tsx, app/components/cave/heal-hint.tsx, app/components/cave/turret-reload-hint.tsx, app/components/cave/cave-view.tsx, __tests__/game/be44-posicao-convites.test.ts, __tests__/components/be44-balao-ajuda.test.tsx, __tests__/lib/be40-pocoes-tela.test.tsx
- Modelo: opus
- Esforço: alto
- Notas: depende da T-175.

## T-180 — Roda de construção com C [pendente]
- Refs: US-147, AC-441, AC-442, AC-443, AC-444, AC-445
- Arquivos: app/hooks/use-build-mode.ts, app/components/cave/build-overlay.tsx, app/components/cave/build-wheel.tsx, app/components/cave/cave-view.tsx, app/types/sound.ts, app/lib/sound-catalog.ts, public/sounds/espada-corta-ar-v2.wav, public/sounds/clique-mineradora-v1.wav, app/page.tsx, __tests__/components/be44-roda-construcao.test.tsx, __tests__/lib/be44-sons-roda.test.ts
- Modelo: opus
- Esforço: alto
- Notas: depende da T-175. O modo construção precisa saber quais espaços da barra têm item (AC-444).
