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

// Troca uma célula do mapa durante a partida e marca que o mapa mudou (a visão guardada é refeita).
export function setCell(map: CaveMap, index: number, char: CellChar): void {
  if (map.cells[index] === char) return;
  map.cells[index] = char;
  (map.changes ??= []).push(index);
  map.version = map.changes.length;
}

export function stepFrom(position: Position, direction: Direction, distance = 1): Position {
  return { x: position.x + STEP[direction].x * distance, y: position.y + STEP[direction].y * distance };
}

export function angleForDirection(direction: Direction): number {
  return direction === "right" ? 0 : direction === "down" ? 90 : direction === "left" ? 180 : -90;
}

export function directionForAngle(angle: number): Direction {
  const normalized = ((angle % 360) + 360) % 360;
  if (normalized >= 45 && normalized < 135) return "down";
  if (normalized >= 135 && normalized < 225) return "left";
  if (normalized >= 225 && normalized < 315) return "up";
  return "right";
}
