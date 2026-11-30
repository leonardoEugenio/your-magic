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

// Percorre a linha reta célula a célula (Bresenham) sem montar lista de pontos.
export function hasLineOfSight(cave: Cave, from: Position, to: Position): boolean {
  const dx = Math.abs(to.x - from.x);
  const dy = Math.abs(to.y - from.y);
  const stepX = from.x < to.x ? 1 : -1;
  const stepY = from.y < to.y ? 1 : -1;
  const targetBlocks = opaque(cave, to.x, to.y);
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
      if (opaque(cave, x, y)) return false;
    }
    // Uma parede alvo aparece; duas paredes adjacentes vedam a quina atrás delas. A exceção
    // vale só para o último passo (a própria parede alvo): uma parede mais longe, atrás de
    // uma quina fechada, continua escondida mesmo com o bloco do meio quebrado.
    if (x !== previousX && y !== previousY && !(isTarget && targetBlocks)) {
      if (opaque(cave, x, previousY) && opaque(cave, previousX, y)) return false;
    }
  }
  return true;
}

export function visibleMapRows(cave: Cave, origin: Position): string[] {
  return Array.from({ length: cave.map.height }, (_, y) => {
    let row = "";
    for (let x = 0; x < cave.map.width; x++) {
      const cell = cellAt(cave, x, y);
      row += cell !== null && hasLineOfSight(cave, origin, { x, y }) ? cell : HIDDEN;
    }
    return row;
  });
}

export function mapCell(cave: Cave, x: number, y: number): CellChar | null {
  return cellAt(cave, x, y);
}
