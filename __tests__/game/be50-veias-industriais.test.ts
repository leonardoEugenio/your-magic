import { cellIndex, generateMap } from "@/app/game/map";
import { growVein, VEIN_START_CHANCE, veinChance } from "@/app/game/ore-veins";
import { zoneAt } from "@/app/game/blocks";
import type { CaveMap, CellChar } from "@/app/types/cave";

const TWENTY_SEEDS = Array.from({ length: 20 }, (_, i) => 1000 + i * 37);

// Mapa 7 × 7 todo de parede roxa, com a borda de rocha.
function wallMap(): CaveMap {
  const size = 7;
  const cells = new Array<CellChar>(size * size).fill("#");
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) if (x === 0 || y === 0 || x === size - 1 || y === size - 1) cells[y * size + x] = "X";
  }
  return { width: size, height: size, cells, flags: { vermelho: { x: 1, y: 1 }, azul: { x: 5, y: 5 } } };
}

const at = (map: CaveMap, x: number, y: number) => map.cells[cellIndex(map, x, y)];

// Toda célula de dentro da borda, com a posição.
function interior(map: CaveMap) {
  const cells: { x: number; y: number; cell: CellChar }[] = [];
  for (let y = 1; y < map.height - 1; y++) {
    for (let x = 1; x < map.width - 1; x++) cells.push({ x, y, cell: at(map, x, y) });
  }
  return cells;
}

// Tamanho médio das veias (grupos de minério colados de lado) que começam em cada zona.
function averageVeinSize(map: CaveMap) {
  const seen = new Set<number>();
  const sizes = { base: [] as number[], meio: [] as number[] };
  for (const { x, y } of interior(map).filter(({ cell }) => cell === "i")) {
    const first = cellIndex(map, x, y);
    if (seen.has(first)) continue;
    seen.add(first);
    const stack = [{ x, y }];
    let size = 0;
    while (stack.length > 0) {
      const ore = stack.pop()!;
      size++;
      const sides = [{ x: ore.x, y: ore.y - 1 }, { x: ore.x, y: ore.y + 1 }, { x: ore.x - 1, y: ore.y }, { x: ore.x + 1, y: ore.y }];
      const fresh = sides.filter((side) => at(map, side.x, side.y) === "i" && !seen.has(cellIndex(map, side.x, side.y)));
      fresh.forEach((side) => seen.add(cellIndex(map, side.x, side.y)));
      stack.push(...fresh);
    }
    sizes[zoneAt(map, x)].push(size);
  }
  return sizes;
}

// Sorteios em fila; depois que a fila acaba, sempre 0,99 (nada nasce).
function queuedRandom(values: number[]) {
  return () => (values.length > 0 ? values.shift()! : 0.99);
}

describe("be50 — veias de minério industrial", () => {
  it("@spec:AC-488 a chance começa em 15% e divide por 1,5 a cada geração", () => {
    expect(veinChance(1)).toBeCloseTo(0.15, 10);
    expect(veinChance(2)).toBeCloseTo(0.1, 10);
    expect(veinChance(3)).toBeCloseTo(0.0667, 4);
    expect(veinChance(4)).toBeCloseTo(0.0444, 4);
  });

  it.each([
    [0.09, "i"],
    [0.11, "#"],
  ])("@spec:AC-489 o vizinho do filho nasce com sorteio abaixo de 10%% (sorteio %d → %s)", (draw, expected) => {
    const map = wallMap();
    map.cells[cellIndex(map, 3, 3)] = "i";
    // Vizinhos na ordem em cima, embaixo, esquerda, direita. Geração 1 (15%):
    // só o de cima (3,2) nasce. Geração 2 (10%): o de cima do filho (3,1) é sorteado com `draw`.
    growVein(map, { x: 3, y: 3 }, queuedRandom([0.14, 0.5, 0.5, 0.5, draw]));
    expect(at(map, 3, 2)).toBe("i");
    expect(at(map, 3, 4)).toBe("#");
    expect(at(map, 3, 1)).toBe(expected);
  });

  it("@spec:AC-490 a veia só cresce sobre parede roxa ou escura", () => {
    const map = wallMap();
    map.cells[cellIndex(map, 3, 3)] = "i";
    map.cells[cellIndex(map, 3, 2)] = "."; // caminho em cima
    map.cells[cellIndex(map, 3, 4)] = "D"; // bloco escuro embaixo
    map.cells[cellIndex(map, 2, 3)] = "r"; // bandeira à esquerda
    map.cells[cellIndex(map, 4, 3)] = "i"; // minério que já existe à direita
    growVein(map, { x: 3, y: 3 }, () => 0); // todo sorteio passa
    expect(at(map, 3, 2)).toBe(".");
    expect(at(map, 2, 3)).toBe("r");
    expect(at(map, 3, 4)).toBe("i");
    // A borda de rocha nunca vira minério, mesmo com todo sorteio passando.
    expect(map.cells.filter((cell) => cell === "X").length).toBe(24);
    // E toda parede alcançável virou minério (o sorteio sempre passou).
    expect(map.cells.every((cell) => cell !== "#")).toBe(true);
  });

  it("@spec:AC-491 no mapa gerado, pelo menos 30% dos minérios estão colados em outro", () => {
    let ores = 0;
    let glued = 0;
    for (const seed of TWENTY_SEEDS) {
      const map = generateMap(seed);
      for (const { x, y } of interior(map).filter(({ cell }) => cell === "i")) {
        ores++;
        const neighbors = [at(map, x, y - 1), at(map, x, y + 1), at(map, x - 1, y), at(map, x + 1, y)];
        if (neighbors.includes("i")) glued++;
      }
    }
    expect(glued / ores).toBeGreaterThanOrEqual(0.3);
  });

  it("@spec:AC-492 nasce mais minério: de 2% a 4% das paredes da base e de 4,5% a 8% das do meio", () => {
    const ratios = TWENTY_SEEDS.map((seed) => {
      const map = generateMap(seed);
      const count = { base: { ore: 0, walls: 0 }, meio: { ore: 0, walls: 0 } };
      for (const { x, cell } of interior(map).filter(({ cell }) => ["#", "D", "i"].includes(cell))) {
        const zone = count[zoneAt(map, x)];
        zone.walls++;
        if (cell === "i") zone.ore++;
      }
      return { base: count.base.ore / count.base.walls, meio: count.meio.ore / count.meio.walls };
    });
    const base = ratios.reduce((sum, r) => sum + r.base, 0) / ratios.length;
    const meio = ratios.reduce((sum, r) => sum + r.meio, 0) / ratios.length;
    expect(base).toBeGreaterThanOrEqual(0.02);
    expect(base).toBeLessThanOrEqual(0.04);
    expect(meio).toBeGreaterThanOrEqual(0.045);
    expect(meio).toBeLessThanOrEqual(0.08);
    expect(meio).toBeGreaterThan(base);
  });

  it("@spec:AC-493 na base as veias são menores: a chance começa em 7,5% e as veias têm menos minério que as do meio", () => {
    expect(veinChance(1, VEIN_START_CHANCE.base)).toBeCloseTo(0.075, 10);
    expect(veinChance(2, VEIN_START_CHANCE.base)).toBeCloseTo(0.05, 10);
    const sizes = { base: [] as number[], meio: [] as number[] };
    for (const seed of TWENTY_SEEDS) {
      const map = averageVeinSize(generateMap(seed));
      sizes.base.push(...map.base);
      sizes.meio.push(...map.meio);
    }
    const average = (values: number[]) => values.reduce((sum, v) => sum + v, 0) / values.length;
    expect(average(sizes.base)).toBeLessThan(average(sizes.meio));
  });
});
