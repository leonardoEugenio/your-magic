import type { Cave, CellChar, Position, ViewChar } from "@/app/types/cave";

const HIDDEN: ViewChar = " ";
const blocksSight = (cell: CellChar): boolean => cell === "#" || cell === "X";

function cellAt(cave: Cave, x: number, y: number): CellChar | null {
  const { width, height, cells } = cave.map;
  if (x < 0 || y < 0 || x >= width || y >= height) return null;
  return cells[y * width + x];
}

function lineBetween(from: Position, to: Position): Position[] {
  const points: Position[] = [];
  const dx = Math.abs(to.x - from.x);
  const dy = Math.abs(to.y - from.y);
  const stepX = from.x < to.x ? 1 : -1;
  const stepY = from.y < to.y ? 1 : -1;
  let error = dx - dy;
  let x = from.x;
  let y = from.y;
  while (true) {
    points.push({ x, y });
    if (x === to.x && y === to.y) return points;
    const doubled = 2 * error;
    if (doubled > -dy) {
      error -= dy;
      x += stepX;
    }
    if (doubled < dx) {
      error += dx;
      y += stepY;
    }
  }
}

export function hasLineOfSight(cave: Cave, from: Position, to: Position): boolean {
  const line = lineBetween(from, to);
  const targetCell = cellAt(cave, to.x, to.y);
  for (let i = 1; i < line.length; i++) {
    const previous = line[i - 1];
    const current = line[i];
    if (i < line.length - 1) {
      const cell = cellAt(cave, current.x, current.y);
      if (cell === null || blocksSight(cell)) return false;
    }
    // Uma parede alvo aparece; duas paredes adjacentes vedam a quina atrás delas.
    if (current.x !== previous.x && current.y !== previous.y && !blocksSight(targetCell ?? ".")) {
      const sideX = cellAt(cave, current.x, previous.y);
      const sideY = cellAt(cave, previous.x, current.y);
      if (sideX && sideY && blocksSight(sideX) && blocksSight(sideY)) return false;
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
