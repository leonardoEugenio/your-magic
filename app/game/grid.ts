import type { CaveMap, CellChar, Direction, Position } from "@/app/types/cave";

// Um passo em cada direção da grade.
export const STEP: Record<Direction, Position> = {
  up: { x: 0, y: -1 },
  down: { x: 0, y: 1 },
  left: { x: -1, y: 0 },
  right: { x: 1, y: 0 },
};

export function cellAt(map: CaveMap, x: number, y: number): CellChar | undefined {
  if (x < 0 || y < 0 || x >= map.width || y >= map.height) return undefined;
  return map.cells[y * map.width + x];
}

export function stepFrom(position: Position, direction: Direction, distance = 1): Position {
  return { x: position.x + STEP[direction].x * distance, y: position.y + STEP[direction].y * distance };
}
