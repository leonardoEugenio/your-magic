# Design: be15-canvas-fluido

## Camadas da tela da caverna

```
data-cave-frame  (janela 21 × 15, --cell)
├── <canvas data-cave-canvas>      terreno + sombra, pintado pelo laço de quadros
├── grade lógica role="grid"       315 divs sem desenho (data-cell, data-x, data-vis…)
├── camada de entidades            presa à câmera, movida por transform a cada quadro
│   ├── outros jogadores           PlayerSprite (SVG de hoje), key = username
│   ├── projéteis, C4, destroços   desenhos de hoje
├── boneco do jogador              preso ao centro da tela
└── mira                           SVG de hoje
```

## Arte (app/lib/cave-paint.ts)

- `tileRects(kind, x, y, borders)` devolve a lista de retângulos
  `{ x, y, w, h, fill, opacity? }` em unidades do tile (16 × 16). É a mesma arte
  do `cave-tile.tsx` de hoje (pedrinhas, pontinhos, tons, juntas, borda, face da
  frente, sombra, rachaduras, bandeira), agora em dados puros. Os cantos
  "comidos" dos blocos viram 3 retângulos em vez de um `path`.
- `paintCell(ctx, …)` pinta a lista num contexto 2D.
- O teste de arte compara a lista de retângulos, não pixels.

## Imagem do mapa (app/lib/cave-bitmap.ts)

- Um canvas fora da tela com o mapa inteiro: 100 × 60 células × 16 px
  (1600 × 960 px, ~6 MB). Cada célula conhecida é pintada uma vez.
- A cada view, `diffKnown(previous, current)` diz quais células mudaram de tipo,
  de rachadura ou de conhecimento; essas e as vizinhas de cima e de baixo são
  repintadas (as bordas dependem delas).
- Células nunca vistas ficam transparentes (fundo `cave-void`).

## Laço de quadros (app/hooks/use-cave-renderer.ts)

- `requestAnimationFrame` contínuo enquanto a caverna está montada.
- A cada quadro:
  1. avança a câmera e cada boneco com `app/lib/smooth-motion.ts`;
  2. `drawImage` de um recorte da imagem do mapa no canvas visível (uma
     chamada);
  3. escurece a memória longe da janela (penumbra) e pinta a sombra;
  4. escreve `transform` na camada de entidades e em cada boneco.
- O canvas tem `devicePixelRatio` e `imageSmoothingEnabled = false` (pixel art).

## Movimento (app/lib/smooth-motion.ts)

- Cada coisa que anda (câmera, outro jogador) tem `shown` (posição na tela) e
  `target` (última do servidor).
- `advance(state, dtMs)`: anda em direção a `target` a 1 célula / 100 ms; se
  ficou mais de 1 célula atrás, a velocidade dobra até alcançar (ASM-091).
  Nunca ultrapassa o alvo, nunca volta.
- Alvo a mais de 1,5 célula (salto, respawn) → `shown = target` na hora.
- O tempo do quadro é limitado a 50 ms (aba voltando do fundo não dá pulo
  enorme).

## Sombra

- Um canvas pequeno de (21 + 4) × (15 + 4) pixels guarda o alfa de cada célula
  (`lightLevel`, penumbra, desconhecido). É desenhado ampliado com
  `imageSmoothingEnabled = true` → borda suave sem filtro de desfoque (ASM-092).
- Recalculado só quando a view muda; fica preso à tela (como na be13).

## Mira e rosto

- Cliente: `use-room` já guarda `aimAngle`. Passa a mandar `{ type: "aim",
  angle }` no máximo a cada 50 ms, e só se mudou ≥ 1 grau; a última sempre vai
  (um temporizador manda a pendente).
- Servidor: `cave.ts#aim(cave, id, angle)` guarda `player.aimAngle` (ângulo
  normalizado) e devolve se mudou ≥ 1 grau. **Não toca em `facing`.**
- `vision.ts`: `SpriteState` ganha `aimAngle`.
- `PlayerSprite`: a direção do rosto, da faixa e do braço vem de
  `directionForAngle(aimAngle)`; as pernas seguem `steps` como hoje.

## Teclado segurado

- `useMoveKeys` guarda os callbacks num `ref` atualizado a cada render; o efeito
  só depende de `enabled`. Redesenhar a página não desfaz mais as teclas
  seguradas.
