import { VIEW_HEIGHT, VIEW_WIDTH } from "@/app/types/cave";

// Área do mundo que cada jogador enxerga, igual para todos: no máximo 16:9, com a altura
// da janela lógica do jogo (VIEW_HEIGHT células). Tela mais larga (16:10 ao contrário,
// ultrawide) não vê mais para os lados, e tela mais alta não vê mais para cima e para
// baixo: o que sobra fica preto. Tela mais estreita que 16:9 vê um pouco menos.
export const MAX_VISIBLE_WIDTH_CELLS = (VIEW_HEIGHT * 16) / 9;

export type ViewBox = {
  // Pixels por célula (a janela lógica de VIEW_WIDTH × VIEW_HEIGHT cabe na área, centralizada).
  cell: number;
  // Quantas células se enxerga em cada direção (largura e altura da caixa visível).
  widthCells: number;
  heightCells: number;
};

// Mesma conta do CSS do quadro do jogo (cave-view.tsx): ele cabe na área e a célula é 1/VIEW_WIDTH dele.
export function viewBoxOf(areaWidth: number, areaHeight: number): ViewBox {
  const frame = Math.min(areaWidth, (areaHeight * VIEW_WIDTH) / VIEW_HEIGHT);
  const cell = frame / VIEW_WIDTH;
  if (cell <= 0) return { cell: 0, widthCells: 0, heightCells: 0 };
  return { cell, widthCells: Math.min(areaWidth / cell, MAX_VISIBLE_WIDTH_CELLS), heightCells: Math.min(areaHeight / cell, VIEW_HEIGHT) };
}
