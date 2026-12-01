import type { Cave, Position } from "@/app/types/cave";

const LIGHT_TRAIL = 3;
const LAMP_REACH = 3;
const keyOf = ({ x, y }: Position): string => `${x},${y}`;

function lightSquare(lit: Map<string, Position>, center: Position, reach: number): void {
  for (let dy = -reach; dy <= reach; dy++) {
    for (let dx = -reach; dx <= reach; dx++) {
      const cell = { x: center.x + dx, y: center.y + dy };
      lit.set(keyOf(cell), cell);
    }
  }
}

export function litCells(cave: Cave): Map<string, Position> {
  const lit = new Map<string, Position>();
  for (const { position, from, angle } of cave.projectiles) {
    lightSquare(lit, { x: Math.round(position.x), y: Math.round(position.y) }, 1);
    const radians = (angle * Math.PI) / 180;
    const travelled = Math.hypot(position.x - from.x, position.y - from.y);
    for (let back = 1; back <= Math.min(LIGHT_TRAIL, Math.floor(travelled)); back++) {
      const behind = {
        x: Math.round(position.x - Math.cos(radians) * back),
        y: Math.round(position.y - Math.sin(radians) * back),
      };
      lit.set(keyOf(behind), behind);
    }
  }
  for (const { position, radius } of cave.explosions) lightSquare(lit, position, radius + 1);
  // Os postes de luz do ferro-velho da mineradora acendem em volta deles, sempre.
  for (const lamp of cave.map.lamps ?? []) lightSquare(lit, lamp, LAMP_REACH);
  return lit;
}
