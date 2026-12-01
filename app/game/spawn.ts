import { cellAt } from "@/app/game/grid";
import type { Cave, Position } from "@/app/types/cave";
import type { Team } from "@/app/types/room";

// A base é uma área de 5 × 5 com a bandeira no centro.
const BASE_RADIUS = 2;

// Primeira célula de caminho da base (ordem de leitura, a partir do lado de dentro da casa) sem ninguém,
// ou a primeira delas quando todas estiverem ocupadas.
export function findSpawn(cave: Cave, team: Team, ignoreId?: string): Position {
  const flag = cave.map.flags[team];
  const free: Position[] = [];
  // Do lado de dentro da casa (longe da porta) para o da porta, igual para os dois times: assim o
  // jogador nasce à mesma distância da loja nos dois lados do mapa.
  const step = flag.x < cave.map.width / 2 ? 1 : -1;
  for (let y = flag.y - BASE_RADIUS; y <= flag.y + BASE_RADIUS; y++) {
    for (let offset = -BASE_RADIUS; offset <= BASE_RADIUS; offset++) {
      const x = flag.x + offset * step;
      if (cellAt(cave.map, x, y) === "." && !cave.structures.has(y * cave.map.width + x)) free.push({ x, y });
    }
  }
  const others = [...cave.players.values()].filter((p) => p.id !== ignoreId);
  const empty = free.find((c) => !others.some((p) => p.position.x === c.x && p.position.y === c.y));
  return { ...(empty ?? free[0]) };
}
