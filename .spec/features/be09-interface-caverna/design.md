# Design: Interface em tela cheia da caverna

> feature: be09-interface-caverna

## Onde cada coisa mora hoje

| Responsabilidade | Arquivo |
|---|---|
| Visão (linha reta, janela 21 × 15) | `app/game/vision.ts` (servidor) |
| Renderização do mapa + câmera (grade centrada que desliza) | `app/components/cave/cave-view.tsx`, `app/hooks/use-cave-motion.ts` |
| Tiles e paredes | cores Tailwind em `cave-view.tsx` |
| Boneco e animações | `player-sprite.tsx`, `sprite-face.tsx`, `weapon-glyph.tsx`, `globals.css` |
| HUD | `cave-hud.tsx` |
| Barra de armas | `weapon-bar.tsx` |
| Criação de armas | `weapon-forge.tsx` + estado em `app/hooks/use-room.ts` |
| Composição da tela | `app/page.tsx` |

## Decisões

1. **Continua DOM, não `<canvas>`.** A grade 21 × 15 segue como `div`s com
   `data-cell/data-x/data-y` (os E2E dependem disso). Cada célula ganha um
   SVG de pixel art (`shape-rendering: crispEdges`). 315 células com SVG
   pequeno são leves; evita reescrever câmera, deslize e testes.
2. **Tela em 3 faixas** (`app/page.tsx`): HUD superior (auto), área do jogo
   (`flex-1`, `container-type: size`), HUD inferior (auto). A grade usa
   `width: min(100cqw, 100cqh * 21 / 15)` e `aspect-ratio: 21 / 15`, então
   cabe inteira, quadrada e centralizada; o fundo da página é o preto da
   área desconhecida. `h-dvh w-screen overflow-hidden`. Área segura via
   `viewport.viewportFit = "cover"` em `layout.tsx` + `env(safe-area-inset-*)`.
3. **Coordenada absoluta na view.** `PlayerView.origin` (canto superior
   esquerdo da janela no mapa) é a única mudança de contrato. Com ela a tela
   sabe a célula absoluta de cada quadrado: pedrinhas e tons de parede são
   determinísticos por célula do mapa, e a memória do explorado é indexada
   por ela. O jogador já sabe onde está; não vaza informação nova.
4. **Raio no servidor.** `buildView` só manda a célula se
   `dx² + dy² ≤ VISION_RADIUS²` **e** a linha reta não passa por parede.
   Jogadores fora do raio não vão na view (regra autoritativa).
5. **Arte determinística em função pura** — `app/lib/cave-art.ts`:
   `cellHash(x, y)`, `pebblesAt(x, y)` (0 a 3 pedrinhas, tamanhos e posições)
   e `wallTone(x, y)` (0 a 2). Sem estado, testável no Jest.
6. **Luz em função pura** — `app/lib/cave-light.ts`: `lightLevel(dx, dy)`
   (1 até 3 células, cai até ~0,55 no raio) e `PENUMBRA = 0.3`. A tela põe uma
   camada de sombra por célula (`opacity = 1 - luz`) num layer com
   `filter: blur()` dentro da grade, então a sombra desliza junto com o mapa
   e a borda fica suave. O HUD está fora da grade: nunca é sombreado.
7. **Memória do explorado** — `app/lib/explored.ts` (`rememberView`, pura:
   devolve um novo `Map<"x,y", CellChar>` com as células visíveis da view)
   + `app/hooks/use-explored.ts` (guarda o mapa entre views). Na área
   explorada a célula é desenhada com a lembrança, em penumbra, sem
   jogadores; bandeira lembrada vira só o pedestal (AC-096).
   `data-cell` continua sendo o que o servidor mandou (" " fora da visão);
   o estado vai em `data-vis="visivel|explorado|desconhecido"`.
8. **Bandeira como objeto** — `flag-object.tsx`: mastro, pano, losango,
   pedestal, círculo de runas e luz radial na cor do time; mesma estrutura
   para os dois times (só a cor muda). Renderizada sobre a célula `r`/`b`
   visível, com `data-flag="<time>"` — o gancho para a captura futura.
9. **Boneco** — o SVG ganha os dois braços e as mãos como partes próprias;
   o CSS ganha os ciclos de caminhada de frente/de perfil (por
   `data-facing`) e a respiração de idle. Círculo mágico em
   `magic-circle.tsx`, na cor do time de cada boneco (ASM-062). Os
   `data-part` e `data-pose` atuais continuam.
10. **Forja** — `use-room` passa a guardar o último `forgeResult`
    (`forgeSuccess: { slot }`); a forja monta a mensagem com o nome e o preço
    de `view.slotDetails[slot]`. A área de mensagem tem tamanho fixo
    (não empurra nada).

## Paleta

Roxo escuro `#1a1025` (fundo), chão `#3b2a4f`/`#33243f`, pedra
`#6b4f8a` (topo) / `#4a3563` (frente) / `#1c1326` (contorno), rocha da borda
`#2a1f36`, violeta `#a855f7`, azul `#3b82f6`, vermelho `#ef4444`,
dourado `#fbbf24`.

## Arquivos

Novos: `app/lib/cave-art.ts`, `app/lib/cave-light.ts`, `app/lib/explored.ts`,
`app/hooks/use-explored.ts`, `app/components/cave/cave-tile.tsx`,
`app/components/cave/flag-object.tsx`, `app/components/cave/magic-circle.tsx`,
`app/components/cave/hud-icons.tsx`.

Alterados: `app/game/vision.ts`, `app/types/cave.ts`, `app/page.tsx`,
`app/layout.tsx`, `app/globals.css`, `app/components/cave/*` (view, hud,
barra, forja, boneco), `app/hooks/use-room.ts`.
