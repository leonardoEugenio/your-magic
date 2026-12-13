import { isBreakable, zoneAt } from "@/app/game/blocks";
import { mulberry32, randomInt } from "@/app/lib/random";
import { MAP_HEIGHT, MAP_WIDTH } from "@/app/types/cave";
import type { CaveMap, CellChar, Position, Yard } from "@/app/types/cave";
import { scatterOre } from "@/app/game/ore-veins";
import { inYard, layoutYard, MINER_SIZE, YARD_MARGIN, yardAround } from "@/app/game/scrap-yard";
import { TEAMS } from "@/app/types/room";
import type { Team } from "@/app/types/room";

export const BASE_SIZE = 5;
// Bolsão perto da bandeira (a até NEAR_FLAG_DISTANCE células) é largo; longe dela é pequeno.
export const POCKET_CELLS = { perto: { min: 8, max: 16 }, longe: { min: 2, max: 6 } };
export const NEAR_FLAG_DISTANCE = 20;
// A mineradora (canto de cima e da esquerda) fica nestas colunas, longe das
// bases, protegida por MINE_COUNT minas na faixa de MINE_RADIUS células em
// volta da área aberta dela (be19).
// Balanceamento geral: 61–98 → 75–83, para ficar à mesma distância das duas bases.
export const MINER_COLUMNS = { min: 75, max: 83 };
export const MINE_COUNT = 4;
export const MINE_RADIUS = 2;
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

// Ordem: borda → zonas → bases → bolsões → minério → espelho → mineradora e minas.
// be62: com `resourceSeed`, o minério e a mineradora saem de outro sorteio e o resto (bolsões) é o mesmo.
export function generateMap(seed: number, resourceSeed?: number): CaveMap {
  let random = mulberry32(seed);
  const map: CaveMap = {
    width: MAP_WIDTH,
    height: MAP_HEIGHT,
    cells: new Array<CellChar>(MAP_WIDTH * MAP_HEIGHT).fill("#"),
    flags: { vermelho: { ...FLAG_POSITIONS.vermelho }, azul: { ...FLAG_POSITIONS.azul } },
    seed,
  };

  carveBorder(map);
  forEachInterior(map, (x, y) => {
    if (zoneAt(map, x) === "meio") map.cells[cellIndex(map, x, y)] = "D"; // terra de ninguém
  });
  for (const team of TEAMS) carveBase(map, team);
  carvePockets(map, random);
  if (resourceSeed !== undefined) random = mulberry32(resourceSeed);
  scatterOre(map, random);
  mirrorHalves(map);
  placeMiner(map, random);
  return map;
}

// Balanceamento geral: a metade azul vira o espelho da vermelha (bolsões, blocos e minério). Sorteado
// lado a lado, um time chegava a ter 36 minérios a mais na base. A mineradora vem depois, no meio.
function mirrorHalves(map: CaveMap) {
  for (let y = 0; y < map.height; y++) {
    for (let x = Math.ceil(map.width / 2); x < map.width; x++) {
      const cell = map.cells[cellIndex(map, map.width - 1 - x, y)];
      map.cells[cellIndex(map, x, y)] = cell === FLAG_CHARS.vermelho ? FLAG_CHARS.azul : cell;
    }
  }
}

function forEachInterior(map: CaveMap, visit: (x: number, y: number) => void) {
  for (let y = 1; y < map.height - 1; y++) {
    for (let x = 1; x < map.width - 1; x++) visit(x, y);
  }
}

function carveBorder(map: CaveMap) {
  for (let y = 0; y < map.height; y++) {
    for (let x = 0; x < map.width; x++) {
      if (x === 0 || y === 0 || x === map.width - 1 || y === map.height - 1) map.cells[cellIndex(map, x, y)] = "X";
    }
  }
}

function carveBase(map: CaveMap, team: Team) {
  const flag = map.flags[team];
  // BASE_SIZE = 5: a base vai de 2 células antes até 2 depois da bandeira.
  for (let y = flag.y - 2; y <= flag.y + 2; y++) {
    for (let x = flag.x - 2; x <= flag.x + 2; x++) {
      map.cells[cellIndex(map, x, y)] = ".";
    }
  }
  map.cells[cellIndex(map, flag.x, flag.y)] = FLAG_CHARS[team];
}

// "perto": a até 20 células da bandeira em qualquer medida de distância (a de
// Manhattan é a mais estreita); "longe": a mais de 20 em qualquer medida (a de
// Chebyshev é a mais estreita). No meio-termo não nasce bolsão, para o tamanho
// do bolsão nunca depender de como se mede a distância.
function pocketKindAt(map: CaveMap, cell: Position): keyof typeof POCKET_CELLS | null {
  const distance = (measure: (dx: number, dy: number) => number) =>
    Math.min(...Object.values(map.flags).map((f) => measure(Math.abs(cell.x - f.x), Math.abs(cell.y - f.y))));
  if (distance((dx, dy) => dx + dy) <= NEAR_FLAG_DISTANCE) return "perto";
  return distance(Math.max) > NEAR_FLAG_DISTANCE ? "longe" : null;
}

// Bolsões são passeios aleatórios. Uma célula só entra se toda a vizinhança
// 3×3 for parede (ou do próprio bolsão): assim os bolsões não encostam na
// borda, nas bases nem uns nos outros.
function carvePockets(map: CaveMap, random: () => number) {
  const target = Math.round(map.width * map.height * POCKET_TARGET_RATIO);
  let carved = 0;
  for (let attempt = 0; attempt < MAX_POCKET_ATTEMPTS && carved < target; attempt++) {
    const pocket = walkPocket(map, random);
    for (const cell of pocket) map.cells[cellIndex(map, cell.x, cell.y)] = ".";
    carved += pocket.length;
  }
}

// Devolve o bolsão sorteado, ou [] se não coube com o tamanho mínimo do seu tipo.
function walkPocket(map: CaveMap, random: () => number): Position[] {
  const start = { x: randomInt(random, 1, map.width - 2), y: randomInt(random, 1, map.height - 2) };
  const kind = pocketKindAt(map, start);
  if (kind === null || !isIsolated(map, start, [])) return [];

  const { min, max } = POCKET_CELLS[kind];
  const size = randomInt(random, min, max);
  const canTake = (cell: Position, pocket: Position[]) =>
    !isInPocket(pocket, cell) && pocketKindAt(map, cell) === kind && isIsolated(map, cell, pocket);
  const canGrow = (pocket: Position[]) =>
    pocket.some((cell) => NEIGHBORS.some((step) => canTake({ x: cell.x + step.x, y: cell.y + step.y }, pocket)));

  const pocket: Position[] = [start];
  while (pocket.length < size && canGrow(pocket)) {
    const origin = pocket[randomInt(random, 0, pocket.length - 1)];
    const step = NEIGHBORS[randomInt(random, 0, NEIGHBORS.length - 1)];
    const next = { x: origin.x + step.x, y: origin.y + step.y };
    if (canTake(next, pocket)) pocket.push(next);
  }
  return pocket.length >= min ? pocket : [];
}

function isInPocket(pocket: Position[], cell: Position): boolean {
  return pocket.some((p) => p.x === cell.x && p.y === cell.y);
}

function isIsolated(map: CaveMap, cell: Position, pocket: Position[]): boolean {
  for (let dy = -1; dy <= 1; dy++) {
    for (let dx = -1; dx <= 1; dx++) {
      const x = cell.x + dx;
      const y = cell.y + dy;
      if (x < 0 || y < 0 || x >= map.width || y >= map.height) return false;
      if (!isInPocket(pocket, { x, y }) && !isBreakable(map.cells[cellIndex(map, x, y)])) return false;
    }
  }
  return true;
}

// Blocos escuros numa faixa de MINE_RADIUS células em volta da área (fora dela).
function darkBlocksAround(map: CaveMap, area: Yard): Position[] {
  const cells: Position[] = [];
  for (let y = area.y - MINE_RADIUS; y < area.y + area.h + MINE_RADIUS; y++) {
    for (let x = area.x - MINE_RADIUS; x < area.x + area.w + MINE_RADIUS; x++) {
      if (!inYard(area, x, y) && map.cells[cellIndex(map, x, y)] === "D") cells.push({ x, y });
    }
  }
  return cells;
}

// Alguma célula da área já é caminho? (então ela fica ligada aos bolsões)
function touchesPath(map: CaveMap, area: Yard): boolean {
  for (let y = area.y; y < area.y + area.h; y++) {
    for (let x = area.x; x < area.x + area.w; x++) if (map.cells[cellIndex(map, x, y)] === ".") return true;
  }
  return false;
}

// A mineradora (2 × 2) fica no meio do mapa, no centro de uma área aberta de
// 8 × 8: 3 células livres de cada lado, sem bloco nem minério, com obstáculos
// de sucata e postes de luz (scrap-yard.ts). A área encosta num bolsão, então
// dá para chegar nela. As minas vão no lugar de blocos escuros em volta dela.
function placeMiner(map: CaveMap, random: () => number) {
  const candidates: Position[] = [];
  for (let y = 1 + YARD_MARGIN; y + MINER_SIZE - 1 + YARD_MARGIN <= map.height - 2; y++) {
    for (let x = Math.max(MINER_COLUMNS.min, 1 + YARD_MARGIN); x <= MINER_COLUMNS.max && x + MINER_SIZE - 1 + YARD_MARGIN <= map.width - 2; x++) {
      if (touchesPath(map, yardAround({ x, y }))) candidates.push({ x, y });
    }
  }
  const miner = candidates.length > 0 ? candidates[randomInt(random, 0, candidates.length - 1)] : { x: Math.floor(map.width / 2), y: Math.floor(map.height / 2) };
  const yard = yardAround(miner);
  for (let y = yard.y; y < yard.y + yard.h; y++) {
    for (let x = yard.x; x < yard.x + yard.w; x++) map.cells[cellIndex(map, x, y)] = ".";
  }
  const { obstacles, lamps } = layoutYard(yard, miner, random);
  for (const cell of obstacles) map.cells[cellIndex(map, cell.x, cell.y)] = "S";
  for (let dy = 0; dy < MINER_SIZE; dy++) {
    for (let dx = 0; dx < MINER_SIZE; dx++) map.cells[cellIndex(map, miner.x + dx, miner.y + dy)] = "M";
  }
  map.miner = miner;
  map.yard = yard;
  map.lamps = lamps;
  const spots = darkBlocksAround(map, yard);
  for (let mine = 0; mine < MINE_COUNT && spots.length > 0; mine++) {
    const [spot] = spots.splice(randomInt(random, 0, spots.length - 1), 1);
    map.cells[cellIndex(map, spot.x, spot.y)] = "m";
  }
}
