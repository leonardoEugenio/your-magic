import { cellAt } from "@/app/game/grid";
import type { Cave, Position } from "@/app/types/cave";
import type { Team } from "@/app/types/room";

// A base é uma área de 5 × 5 com a bandeira no centro.
const BASE_RADIUS = 2;

// Primeira célula de caminho da base (ordem de leitura) sem ninguém,
// ou a primeira delas quando todas estiverem ocupadas.
export function findSpawn(cave: Cave, team: Team, ignoreId?: string): Position {
  const flag = cave.map.flags[team];
  const free: Position[] = [];
  for (let y = flag.y - BASE_RADIUS; y <= flag.y + BASE_RADIUS; y++) {
    for (let x = flag.x - BASE_RADIUS; x <= flag.x + BASE_RADIUS; x++) {
      if (cellAt(cave.map, x, y) === "." && !cave.structures.has(y * cave.map.width + x)) free.push({ x, y });
    }
  }
  const others = [...cave.players.values()].filter((p) => p.id !== ignoreId);
  const empty = free.find((c) => !others.some((p) => p.position.x === c.x && p.position.y === c.y));
  return { ...(empty ?? free[0]) };
}
