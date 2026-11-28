import { generateMap } from "@/app/game/map";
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

// Bolsões = componentes conexos (8 vizinhos) de células "." fora das bases.
function findPockets(map: CaveMap): Position[][] {
  const seen = new Set<number>();
  const pockets: Position[][] = [];
  for (let y = 0; y < map.height; y++) {
    for (let x = 0; x < map.width; x++) {
      if (at(map, x, y) !== "." || isInBase(map, x, y) || seen.has(y * map.width + x)) continue;
      const pocket: Position[] = [];
      const stack = [{ x, y }];
      seen.add(y * map.width + x);
      while (stack.length > 0) {
        const cell = stack.pop()!;
        pocket.push(cell);
        for (let dy = -1; dy <= 1; dy++) {
          for (let dx = -1; dx <= 1; dx++) {
            const nx = cell.x + dx;
            const ny = cell.y + dy;
            const key = ny * map.width + nx;
            if (at(map, nx, ny) === "." && !isInBase(map, nx, ny) && !seen.has(key)) {
              seen.add(key);
              stack.push({ x: nx, y: ny });
            }
          }
        }
      }
      pockets.push(pocket);
    }
  }
  return pockets;
}

describe("geração do mapa", () => {
  it.each(SEEDS)("@spec:AC-010 mapa 100 × 60 com borda de rocha (semente %d)", (seed) => {
    const map = generateMap(seed);
    expect(map.width).toBe(100);
    expect(map.height).toBe(60);
    expect(map.width).toBe(MAP_WIDTH);
    expect(map.height).toBe(MAP_HEIGHT);
    expect(map.cells).toHaveLength(100 * 60);
    for (let x = 0; x < 100; x++) {
      expect(at(map, x, 0)).toBe("X");
      expect(at(map, x, 59)).toBe("X");
    }
    for (let y = 0; y < 60; y++) {
      expect(at(map, 0, y)).toBe("X");
      expect(at(map, 99, y)).toBe("X");
    }
    // Só a borda é rocha: 2 × 100 + 2 × 58 células.
    expect(map.cells.filter((cell) => cell === "X")).toHaveLength(100 * 2 + 58 * 2);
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
        for (let dy = -2; dy <= 2; dy++) {
          for (let dx = -2; dx <= 2; dx++) {
            if (dx === 0 && dy === 0) continue;
            expect(at(map, flag.x + dx, flag.y + dy)).toBe(".");
          }
        }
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
        if (isInBase(map, x, y) || pocketCells.has(y * map.width + x)) continue;
        expect(at(map, x, y)).toBe("#");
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

  it.each(SEEDS)("@spec:AC-011 buracos formam bolsões de 2 a 6 células (semente %d)", (seed) => {
    const pockets = findPockets(generateMap(seed));
    expect(pockets.length).toBeGreaterThan(20);
    for (const pocket of pockets) {
      expect(pocket.length).toBeGreaterThanOrEqual(2);
      expect(pocket.length).toBeLessThanOrEqual(6);
    }
  });

  it.each(SEEDS)("@spec:AC-011 nenhum bolsão encosta numa base: ela é cercada de paredes (semente %d)", (seed) => {
    const map = generateMap(seed);
    for (const flag of Object.values(map.flags)) {
      for (let dy = -3; dy <= 3; dy++) {
        for (let dx = -3; dx <= 3; dx++) {
          const onBaseRing = Math.abs(dx) === 3 || Math.abs(dy) === 3;
          if (onBaseRing) expect(at(map, flag.x + dx, flag.y + dy)).toBe("#");
        }
      }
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
