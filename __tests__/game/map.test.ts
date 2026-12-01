import { isBreakable } from "@/app/game/blocks";
import { generateMap } from "@/app/game/map";
import { inYard } from "@/app/game/scrap-yard";
import type { CaveMap, Position } from "@/app/types/cave";
import { MAP_HEIGHT, MAP_WIDTH } from "@/app/types/cave";

const SEEDS = [1, 42, 2026, 123456789];

function at(map: CaveMap, x: number, y: number) {
  return map.cells[y * map.width + x];
}

// Dentro da área 5 × 5 de alguma base (margin amplia a área).
function isInBase(map: CaveMap, x: number, y: number, margin = 0) {
  return Object.values(map.flags).some(
    (flag) => Math.abs(x - flag.x) <= 2 + margin && Math.abs(y - flag.y) <= 2 + margin,
  );
}

// Células do quadrado de raio `radius` ao redor de `center` (inclui o centro).
function square(center: Position, radius: number): Position[] {
  const cells: Position[] = [];
  for (let dy = -radius; dy <= radius; dy++) {
    for (let dx = -radius; dx <= radius; dx++) cells.push({ x: center.x + dx, y: center.y + dy });
  }
  return cells;
}

const isFreeOutsideBase = (map: CaveMap, cell: Position) => at(map, cell.x, cell.y) === "." && !isInBase(map, cell.x, cell.y);

// Um bolsão: componente conexo (8 vizinhos) de células "." fora das bases, a partir de `start`.
function collectPocket(map: CaveMap, start: Position, seen: Set<number>): Position[] {
  const pocket: Position[] = [];
  const stack = [start];
  seen.add(start.y * map.width + start.x);
  while (stack.length > 0) {
    const cell = stack.pop()!;
    pocket.push(cell);
    const unseen = square(cell, 1).filter((n) => isFreeOutsideBase(map, n) && !seen.has(n.y * map.width + n.x));
    unseen.forEach((n) => seen.add(n.y * map.width + n.x));
    stack.push(...unseen);
  }
  return pocket;
}

function findPockets(map: CaveMap): Position[][] {
  const seen = new Set<number>();
  const pockets: Position[][] = [];
  for (let y = 0; y < map.height; y++) {
    for (let x = 0; x < map.width; x++) {
      if (isFreeOutsideBase(map, { x, y }) && !seen.has(y * map.width + x)) pockets.push(collectPocket(map, { x, y }, seen));
    }
  }
  return pockets;
}

describe("geração do mapa", () => {
  it.each(SEEDS)("@spec:AC-010 mapa 160 × 60 com borda de rocha (semente %d)", (seed) => {
    const map = generateMap(seed);
    expect(map.width).toBe(160);
    expect(map.height).toBe(60);
    expect(map.width).toBe(MAP_WIDTH);
    expect(map.height).toBe(MAP_HEIGHT);
    expect(map.cells).toHaveLength(160 * 60);
    for (let x = 0; x < 160; x++) {
      expect(at(map, x, 0)).toBe("X");
      expect(at(map, x, 59)).toBe("X");
    }
    for (let y = 0; y < 60; y++) {
      expect(at(map, 0, y)).toBe("X");
      expect(at(map, 159, y)).toBe("X");
    }
    // Só a borda é rocha: 2 × 160 + 2 × 58 células.
    expect(map.cells.filter((cell) => cell === "X")).toHaveLength(160 * 2 + 58 * 2);
  });

  it.each(SEEDS)(
    "@spec:AC-010 bandeiras em lados opostos, cada uma no centro de uma área aberta 5 × 5 (semente %d)",
    (seed) => {
      const map = generateMap(seed);
      const { vermelho, azul } = map.flags;
      expect(vermelho.x).toBeLessThan(MAP_WIDTH / 2);
      expect(azul.x).toBeGreaterThan(MAP_WIDTH / 2);
      expect(at(map, vermelho.x, vermelho.y)).toBe("r");
      expect(at(map, azul.x, azul.y)).toBe("b");
      for (const flag of [vermelho, azul]) {
        const baseCells = square(flag, 2).filter((cell) => cell.x !== flag.x || cell.y !== flag.y);
        baseCells.forEach((cell) => expect(at(map, cell.x, cell.y)).toBe("."));
      }
      expect(map.cells.filter((cell) => cell === "r")).toHaveLength(1);
      expect(map.cells.filter((cell) => cell === "b")).toHaveLength(1);
    },
  );

  it.each(SEEDS)("@spec:AC-010 o resto do mapa é parede, exceto pelos buracos (semente %d)", (seed) => {
    const map = generateMap(seed);
    const pocketCells = new Set(findPockets(map).flat().map((cell) => cell.y * map.width + cell.x));
    for (let y = 1; y < map.height - 1; y++) {
      for (let x = 1; x < map.width - 1; x++) {
        // O ferro-velho da mineradora (fase B) é área aberta com sucata, não parede.
        if (isInBase(map, x, y) || pocketCells.has(y * map.width + x) || inYard(map.yard!, x, y)) continue;
        const cell = at(map, x, y);
        expect(isBreakable(cell) || cell === "M").toBe(true);
      }
    }
  });

  it.each(SEEDS)("@spec:AC-011 células vazias fora das bases somam de 3% a 7% do mapa (semente %d)", (seed) => {
    const map = generateMap(seed);
    let empty = 0;
    for (let y = 0; y < map.height; y++) {
      for (let x = 0; x < map.width; x++) {
        if (at(map, x, y) === "." && !isInBase(map, x, y)) empty++;
      }
    }
    const ratio = empty / (map.width * map.height);
    expect(ratio).toBeGreaterThanOrEqual(0.03);
    expect(ratio).toBeLessThanOrEqual(0.07);
  });

  it.each(SEEDS)("@spec:AC-011 buracos formam bolsões de 2 a 6 células longe das bandeiras (semente %d)", (seed) => {
    const map = generateMap(seed);
    // O ferro-velho da mineradora (e o bolsão que encosta nele) não é bolsão.
    const pockets = findPockets(map).filter((pocket) => !pocket.some((cell) => inYard(map.yard!, cell.x, cell.y)));
    expect(pockets.length).toBeGreaterThan(20);
    for (const pocket of pockets) {
      // Perto do spawn (be19, AC-213) os bolsões podem ser maiores.
      const nearFlag = pocket.some((cell) => Object.values(map.flags).some((flag) => Math.max(Math.abs(cell.x - flag.x), Math.abs(cell.y - flag.y)) <= 20));
      expect(pocket.length).toBeGreaterThanOrEqual(2);
      expect(pocket.length).toBeLessThanOrEqual(nearFlag ? 16 : 6);
    }
  });

  it.each(SEEDS)("@spec:AC-011 nenhum bolsão encosta numa base: ela é cercada de paredes (semente %d)", (seed) => {
    const map = generateMap(seed);
    for (const flag of Object.values(map.flags)) {
      const ring = square(flag, 3).filter((cell) => Math.abs(cell.x - flag.x) === 3 || Math.abs(cell.y - flag.y) === 3);
      ring.forEach((cell) => expect(isBreakable(at(map, cell.x, cell.y))).toBe(true));
    }
    for (const pocket of findPockets(map)) {
      for (const cell of pocket) expect(isInBase(map, cell.x, cell.y, 1)).toBe(false);
    }
  });

  it("@spec:AC-011 a mesma semente gera exatamente o mesmo mapa", () => {
    expect(generateMap(42)).toEqual(generateMap(42));
    expect(generateMap(42).cells).not.toEqual(generateMap(43).cells);
  });
});
