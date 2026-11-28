import { mulberry32, randomInt } from "@/app/lib/random";
import { MAP_HEIGHT, MAP_WIDTH } from "@/app/types/cave";
import type { CaveMap, CellChar, Position } from "@/app/types/cave";
import { TEAMS } from "@/app/types/room";
import type { Team } from "@/app/types/room";

export const BASE_SIZE = 5;
export const POCKET_MIN_CELLS = 2;
export const POCKET_MAX_CELLS = 6;
// Fração do mapa que deve virar bolsão (o spec aceita de 3% a 7%).
const POCKET_TARGET_RATIO = 0.05;
const MAX_POCKET_ATTEMPTS = 20000;

const FLAG_POSITIONS: Record<Team, Position> = {
  vermelho: { x: 5, y: MAP_HEIGHT / 2 },
  azul: { x: MAP_WIDTH - 6, y: MAP_HEIGHT / 2 },
};
const FLAG_CHARS: Record<Team, CellChar> = { vermelho: "r", azul: "b" };
const NEIGHBORS: Position[] = [
  { x: 0, y: -1 },
  { x: 0, y: 1 },
  { x: -1, y: 0 },
  { x: 1, y: 0 },
];

export function cellIndex(map: Pick<CaveMap, "width">, x: number, y: number): number {
  return y * map.width + x;
}

export function generateMap(seed: number): CaveMap {
  const random = mulberry32(seed);
  const map: CaveMap = {
    width: MAP_WIDTH,
    height: MAP_HEIGHT,
    cells: new Array<CellChar>(MAP_WIDTH * MAP_HEIGHT).fill("#"),
    flags: { vermelho: { ...FLAG_POSITIONS.vermelho }, azul: { ...FLAG_POSITIONS.azul } },
  };

  carveBorder(map);
  for (const team of TEAMS) carveBase(map, team);
  carvePockets(map, random);
  return map;
}

function carveBorder(map: CaveMap) {
  for (let x = 0; x < map.width; x++) {
    map.cells[cellIndex(map, x, 0)] = "X";
    map.cells[cellIndex(map, x, map.height - 1)] = "X";
  }
  for (let y = 0; y < map.height; y++) {
    map.cells[cellIndex(map, 0, y)] = "X";
    map.cells[cellIndex(map, map.width - 1, y)] = "X";
  }
}

function carveBase(map: CaveMap, team: Team) {
  const flag = map.flags[team];
  const radius = Math.floor(BASE_SIZE / 2);
  for (let y = flag.y - radius; y <= flag.y + radius; y++) {
    for (let x = flag.x - radius; x <= flag.x + radius; x++) {
      map.cells[cellIndex(map, x, y)] = ".";
    }
  }
  map.cells[cellIndex(map, flag.x, flag.y)] = FLAG_CHARS[team];
}

// Bolsões são passeios aleatórios de 2 a 6 células. Uma célula só entra se toda
// a vizinhança 3×3 for parede (ou do próprio bolsão): assim os bolsões não
// encostam na borda, nas bases nem uns nos outros.
function carvePockets(map: CaveMap, random: () => number) {
  const target = Math.round(map.width * map.height * POCKET_TARGET_RATIO);
  let carved = 0;
  for (let attempt = 0; attempt < MAX_POCKET_ATTEMPTS && carved < target; attempt++) {
    const pocket = walkPocket(map, random);
    if (pocket.length < POCKET_MIN_CELLS) continue;
    for (const cell of pocket) map.cells[cellIndex(map, cell.x, cell.y)] = ".";
    carved += pocket.length;
  }
}

function walkPocket(map: CaveMap, random: () => number): Position[] {
  const start = { x: randomInt(random, 1, map.width - 2), y: randomInt(random, 1, map.height - 2) };
  if (!isIsolated(map, start, [])) return [];

  const size = randomInt(random, POCKET_MIN_CELLS, POCKET_MAX_CELLS);
  const pocket: Position[] = [start];
  while (pocket.length < size) {
    const origin = pocket[randomInt(random, 0, pocket.length - 1)];
    const step = NEIGHBORS[randomInt(random, 0, NEIGHBORS.length - 1)];
    const next = { x: origin.x + step.x, y: origin.y + step.y };
    if (isInPocket(pocket, next)) continue;
    if (isIsolated(map, next, pocket)) {
      pocket.push(next);
    } else if (!canGrow(map, pocket)) {
      break; // sem espaço: aceita o bolsão menor (o chamador confere o mínimo)
    }
  }
  return pocket;
}

function isInPocket(pocket: Position[], cell: Position): boolean {
  return pocket.some((p) => p.x === cell.x && p.y === cell.y);
}

function canGrow(map: CaveMap, pocket: Position[]): boolean {
  return pocket.some((cell) =>
    NEIGHBORS.some((step) => {
      const next = { x: cell.x + step.x, y: cell.y + step.y };
      return !isInPocket(pocket, next) && isIsolated(map, next, pocket);
    }),
  );
}

function isIsolated(map: CaveMap, cell: Position, pocket: Position[]): boolean {
  for (let dy = -1; dy <= 1; dy++) {
    for (let dx = -1; dx <= 1; dx++) {
      const x = cell.x + dx;
      const y = cell.y + dy;
      if (x < 0 || y < 0 || x >= map.width || y >= map.height) return false;
      if (!isInPocket(pocket, { x, y }) && map.cells[cellIndex(map, x, y)] !== "#") return false;
    }
  }
  return true;
}
