import { generateMap, MINE_RADIUS } from "@/app/game/map";
import { inYard, MINER_SIZE } from "@/app/game/scrap-yard";
import type { CaveMap, CellChar, Position } from "@/app/types/cave";

const SEEDS = [1, 42, 2026, 123456789];
const TWENTY_SEEDS = Array.from({ length: 20 }, (_, i) => 1000 + i * 37);

const at = (map: CaveMap, x: number, y: number): CellChar => map.cells[y * map.width + x];
const isPath = (cell: CellChar) => cell === "." || cell === "r" || cell === "b";

// Colunas (dentro da borda): base roxa 1–50 e 109–158; terra de ninguém 51–108.
const isBaseColumn = (x: number) => (x >= 1 && x <= 50) || (x >= 109 && x <= 158);
const isMiddleColumn = (x: number) => x >= 51 && x <= 108;

function interiorCells(map: CaveMap): { x: number; y: number; cell: CellChar }[] {
  const cells = [];
  for (let y = 1; y < map.height - 1; y++) {
    for (let x = 1; x < map.width - 1; x++) cells.push({ x, y, cell: at(map, x, y) });
  }
  return cells;
}

const findAll = (map: CaveMap, char: CellChar): Position[] =>
  interiorCells(map).filter(({ cell }) => cell === char);

const chebyshev = (a: Position, b: Position) => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));
const distanceToFlag = (map: CaveMap, cell: Position) => Math.min(...Object.values(map.flags).map((flag) => chebyshev(cell, flag)));

// Bolsões: componentes conexos (8 vizinhos) de caminho fora das bases 5 × 5.
function findPockets(map: CaveMap): Position[][] {
  const isFree = (cell: Position) => at(map, cell.x, cell.y) === "." && distanceToFlag(map, cell) > 2;
  const seen = new Set<string>();
  const pockets: Position[][] = [];
  for (const start of interiorCells(map).filter((cell) => isFree(cell))) {
    if (seen.has(`${start.x},${start.y}`)) continue;
    const pocket: Position[] = [];
    const stack = [{ x: start.x, y: start.y }];
    seen.add(`${start.x},${start.y}`);
    while (stack.length > 0) {
      const current = stack.pop()!;
      pocket.push(current);
      const unseen = interiorCells(map)
        .filter((cell) => chebyshev(cell, current) === 1 && isFree(cell) && !seen.has(`${cell.x},${cell.y}`))
        .map(({ x, y }) => ({ x, y }));
      unseen.forEach((cell) => seen.add(`${cell.x},${cell.y}`));
      stack.push(...unseen);
    }
    pockets.push(pocket);
  }
  return pockets;
}

// O ferro-velho da mineradora (área aberta de 8 × 8 com sucata, scrap-yard.ts)
// não é bolsão: o bolsão que encosta nele faz parte dele.
const outsideYard = (map: CaveMap) => (pocket: Position[]) => !pocket.some((cell) => inYard(map.yard!, cell.x, cell.y));

// Proporção de minério entre as paredes (e minério) de cada zona.
function oreRatios(map: CaveMap) {
  const count = { base: { ore: 0, walls: 0 }, meio: { ore: 0, walls: 0 } };
  for (const { x, cell } of interiorCells(map).filter(({ cell }) => !isPath(cell))) {
    const zone = isBaseColumn(x) ? count.base : count.meio;
    zone.walls++;
    if (cell === "i") zone.ore++;
  }
  return { base: count.base.ore / count.base.walls, meio: count.meio.ore / count.meio.walls };
}

const average = (values: number[]) => values.reduce((sum, v) => sum + v, 0) / values.length;

describe("be19 — gerador do mapa em zonas", () => {
  it.each(SEEDS)("@spec:AC-226 o mapa tem 160 × 60, bandeiras em (5, 30) e (154, 30) e borda de rocha (semente %d)", (seed) => {
    const map = generateMap(seed);
    expect([map.width, map.height, map.cells.length]).toEqual([160, 60, 160 * 60]);
    expect(map.flags.vermelho).toEqual({ x: 5, y: 30 });
    expect(map.flags.azul).toEqual({ x: 154, y: 30 });
    expect(at(map, 5, 30)).toBe("r");
    expect(at(map, 154, 30)).toBe("b");
    const border = map.cells.filter((_, i) => i % 160 === 0 || i % 160 === 159 || i < 160 || i >= 160 * 59);
    expect(border.every((cell) => cell === "X")).toBe(true);
    expect(map.cells.filter((cell) => cell === "X")).toHaveLength(160 * 2 + 58 * 2);
  });

  it("@spec:AC-226 a mesma semente gera o mesmo mapa (com mineradora e minas)", () => {
    expect(generateMap(77)).toEqual(generateMap(77));
    expect(generateMap(77).cells).not.toEqual(generateMap(78).cells);
  });

  it.each(SEEDS)("@spec:AC-211 a base é roxa (ou minério) e o meio é escuro (ou minério, mineradora, mina) (semente %d)", (seed) => {
    const walls = interiorCells(generateMap(seed)).filter(({ cell }) => !isPath(cell));
    const base = walls.filter(({ x }) => isBaseColumn(x));
    const middle = walls.filter(({ x }) => !isBaseColumn(x));
    expect(base.every(({ cell }) => cell === "#" || cell === "i")).toBe(true);
    // No ferro-velho do meio também há sucata ("S").
    expect(middle.every(({ x, cell }) => isMiddleColumn(x) && ["D", "i", "M", "m", "S"].includes(cell))).toBe(true);
    expect(base.filter(({ cell }) => cell === "#").length).toBeGreaterThan(5000);
    expect(middle.filter(({ cell }) => cell === "D").length).toBeGreaterThan(2500);
  });

  it.each(SEEDS)("@spec:AC-213 bolsões a até 20 células de uma bandeira têm 8 a 16 células; os mais longe, 2 a 6 (semente %d)", (seed) => {
    const map = generateMap(seed);
    const pockets = findPockets(map).filter(outsideYard(map));
    const near = pockets.filter((pocket) => pocket.some((cell) => distanceToFlag(map, cell) <= 20));
    const far = pockets.filter((pocket) => pocket.every((cell) => distanceToFlag(map, cell) > 20));
    expect(near.length + far.length).toBe(pockets.length);
    expect(near.length).toBeGreaterThanOrEqual(2);
    expect(far.length).toBeGreaterThan(20);
    expect(near.map((pocket) => pocket.length).every((size) => size >= 8 && size <= 16)).toBe(true);
    expect(far.map((pocket) => pocket.length).every((size) => size >= 2 && size <= 6)).toBe(true);
  });

  it("@spec:AC-215 o minério é de 0,2% a 4% das paredes da base e de 1% a 8% das da terra de ninguém, e é mais comum no meio", () => {
    const ratios = TWENTY_SEEDS.map((seed) => oreRatios(generateMap(seed)));
    const base = average(ratios.map((r) => r.base));
    const middle = average(ratios.map((r) => r.meio));
    expect(base).toBeGreaterThanOrEqual(0.002);
    expect(base).toBeLessThanOrEqual(0.04); // be50: era 1%
    expect(middle).toBeGreaterThanOrEqual(0.01);
    expect(middle).toBeLessThanOrEqual(0.08); // be50: era 4%
    expect(middle).toBeGreaterThan(base);
  });

  it.each([...SEEDS, ...TWENTY_SEEDS])("@spec:AC-219 há uma única mineradora (2 × 2) nas colunas 61 a 98, com caminho vizinho (semente %d)", (seed) => {
    const map = generateMap(seed);
    const miner = map.miner!;
    expect(miner.x).toBeGreaterThanOrEqual(61);
    expect(miner.x).toBeLessThanOrEqual(98);
    // Ferro-velho (fase B): a mineradora ocupa um quadrado de MINER_SIZE × MINER_SIZE a partir de `map.miner`.
    const block: Position[] = [];
    for (let dy = 0; dy < MINER_SIZE; dy++) for (let dx = 0; dx < MINER_SIZE; dx++) block.push({ x: miner.x + dx, y: miner.y + dy });
    expect(findAll(map, "M").map(({ x, y }) => ({ x, y }))).toEqual(block);
    const around = [at(map, miner.x, miner.y - 1), at(map, miner.x, miner.y + MINER_SIZE), at(map, miner.x - 1, miner.y), at(map, miner.x + MINER_SIZE, miner.y)];
    expect(around).toContain(".");
  });

  it.each([...SEEDS, ...TWENTY_SEEDS])("@spec:AC-223 são 4 minas, todas na faixa de MINE_RADIUS células em volta do ferro-velho (semente %d)", (seed) => {
    const map = generateMap(seed);
    const yard = map.yard!;
    const mines = findAll(map, "m");
    expect(mines).toHaveLength(4);
    for (const mine of mines) {
      expect(inYard(yard, mine.x, mine.y)).toBe(false);
      expect(mine.x).toBeGreaterThanOrEqual(yard.x - MINE_RADIUS);
      expect(mine.x).toBeLessThan(yard.x + yard.w + MINE_RADIUS);
      expect(mine.y).toBeGreaterThanOrEqual(yard.y - MINE_RADIUS);
      expect(mine.y).toBeLessThan(yard.y + yard.h + MINE_RADIUS);
    }
  });
});
