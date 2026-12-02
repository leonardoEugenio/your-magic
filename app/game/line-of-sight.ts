import { blocksSight } from "@/app/game/blocks";
import { blocksSightAt } from "@/app/game/structures";
import type { Cave, CellChar, Position, ViewChar } from "@/app/types/cave";

const HIDDEN: ViewChar = " ";

function cellAt(cave: Cave, x: number, y: number): CellChar | null {
  const { width, height, cells } = cave.map;
  if (x < 0 || y < 0 || x >= width || y >= height) return null;
  return cells[y * width + x];
}

// Parede, rocha ou construção que tapa a visão (a escada não tapa).
function opaque(cave: Cave, x: number, y: number): boolean {
  const cell = cellAt(cave, x, y);
  return cell === null || blocksSight(cell) || blocksSightAt(cave, x, y);
}

// Percorre a linha reta célula a célula (Bresenham) sem montar lista de pontos. `blocks` diz se uma
// célula tapa a visão: a regra é uma só para a torreta, para as quinas e para a visão do mapa.
function clearLine(from: Position, to: Position, blocks: (x: number, y: number) => boolean): boolean {
  const dx = Math.abs(to.x - from.x);
  const dy = Math.abs(to.y - from.y);
  const stepX = from.x < to.x ? 1 : -1;
  const stepY = from.y < to.y ? 1 : -1;
  const targetBlocks = blocks(to.x, to.y);
  let error = dx - dy;
  let x = from.x;
  let y = from.y;
  while (x !== to.x || y !== to.y) {
    const previousX = x;
    const previousY = y;
    const doubled = 2 * error;
    if (doubled > -dy) {
      error -= dy;
      x += stepX;
    }
    if (doubled < dx) {
      error += dx;
      y += stepY;
    }
    const isTarget = x === to.x && y === to.y;
    if (!isTarget) {
      if (blocks(x, y)) return false;
    }
    // Uma parede alvo aparece; duas paredes adjacentes vedam a quina atrás delas. A exceção
    // vale só para o último passo (a própria parede alvo): uma parede mais longe, atrás de
    // uma quina fechada, continua escondida mesmo com o bloco do meio quebrado.
    if (x !== previousX && y !== previousY && !(isTarget && targetBlocks)) {
      if (blocks(x, previousY) && blocks(previousX, y)) return false;
    }
  }
  return true;
}

export function hasLineOfSight(cave: Cave, from: Position, to: Position): boolean {
  return clearLine(from, to, (x, y) => opaque(cave, x, y));
}

// O mapa inteiro visto de `origin`. Antes de traçar as 9 600 linhas, monta uma vez a grade do que tapa a
// visão (o mesmo `opaque`), e cada passo das linhas só lê a grade: o resultado é igual, e sai mais rápido.
export function visibleMapRows(cave: Cave, origin: Position): string[] {
  const { width, height, cells } = cave.map;
  const grid = new Uint8Array(width * height);
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) grid[y * width + x] = opaque(cave, x, y) ? 1 : 0;
  const blocks = (x: number, y: number) => x < 0 || y < 0 || x >= width || y >= height || grid[y * width + x] === 1;
  return Array.from({ length: height }, (_, y) => {
    let row = "";
    for (let x = 0; x < width; x++) row += clearLine(origin, { x, y }, blocks) ? cells[y * width + x] : HIDDEN;
    return row;
  });
}

export function mapCell(cave: Cave, x: number, y: number): CellChar | null {
  return cellAt(cave, x, y);
}
