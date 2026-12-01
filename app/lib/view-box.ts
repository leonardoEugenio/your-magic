// Área do mundo que cada jogador enxerga, igual para todos: 16:9 com VISIBLE_WIDTH_CELLS ×
// VISIBLE_HEIGHT_CELLS células. A tela inteira, sem as barras de cima e de baixo, que ficam
// por cima do jogo. Num monitor 16:9 o jogo preenche tudo; tela de outra proporção (16:10,
// ultrawide, 4:3) mostra a mesma área, centralizada, e o que sobra fica preto.
export const VISIBLE_WIDTH_CELLS = 40;
export const VISIBLE_HEIGHT_CELLS = 22.5;

// Tamanho de uma célula na tela, em CSS: a caixa 16:9 cabe na janela inteira. Fica aqui, em
// estilo direto, e não numa variável do globals.css (o processador de CSS a descartava).
export const VIEW_CELL_CSS = `min(100vw / ${VISIBLE_WIDTH_CELLS}, 100dvh / ${VISIBLE_HEIGHT_CELLS})`;

// Tamanho da caixa visível em CSS.
export const VIEW_BOX_STYLE = {
  width: `calc(${VIEW_CELL_CSS} * ${VISIBLE_WIDTH_CELLS})`,
  height: `calc(${VIEW_CELL_CSS} * ${VISIBLE_HEIGHT_CELLS})`,
} as const;
