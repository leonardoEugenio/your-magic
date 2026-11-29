import { blockSeam, cellHash, pebblesAt, wallTone } from "@/app/lib/cave-art";
import { MAP_HEIGHT, MAP_WIDTH } from "@/app/types/cave";

function everyCell(): [number, number][] {
  const cells: [number, number][] = [];
  for (let y = 0; y < MAP_HEIGHT; y++) for (let x = 0; x < MAP_WIDTH; x++) cells.push([x, y]);
  return cells;
}

describe("arte da caverna", () => {
  // 19ba255: metade dos enfeites do chão (antes entre 10% e 35%).
  it("@spec:AC-093 entre 5% e 17,5% das células de chão têm pedrinhas, de tamanhos e grupos variados", () => {
    const withPebbles = everyCell().map(([x, y]) => pebblesAt(x, y)).filter((pebbles) => pebbles.length > 0);
    const ratio = withPebbles.length / (MAP_WIDTH * MAP_HEIGHT);
    expect(ratio).toBeGreaterThanOrEqual(0.05);
    expect(ratio).toBeLessThanOrEqual(0.175);

    const sizes = new Set(withPebbles.flat().map((pebble) => pebble.size));
    const groups = new Set(withPebbles.map((pebbles) => pebbles.length));
    expect([...sizes].sort()).toEqual([1, 2, 3]);
    expect([...groups].sort()).toEqual([1, 2, 3]);
  });

  it("@spec:AC-093 a mesma célula do mapa tem sempre as mesmas pedrinhas, dentro do desenho", () => {
    for (const [x, y] of everyCell().slice(0, 2000)) {
      const pebbles = pebblesAt(x, y);
      expect(pebblesAt(x, y)).toEqual(pebbles);
      for (const pebble of pebbles) {
        expect(pebble.x).toBeGreaterThanOrEqual(0);
        expect(pebble.x + pebble.size + 1).toBeLessThanOrEqual(16);
        expect(pebble.y + pebble.size + 1).toBeLessThanOrEqual(16);
      }
    }
    expect(cellHash(3, 4)).toBe(cellHash(3, 4));
    expect(cellHash(3, 4)).not.toBe(cellHash(4, 3));
  });

  it("@spec:AC-093 o chão só tem pedras: nenhum cristal nem tocha", () => {
    const kinds = new Set(everyCell().flatMap(([x, y]) => pebblesAt(x, y).map((pebble) => pebble.kind)));
    expect([...kinds]).toEqual(["pedra"]);
  });

  it("@spec:AC-094 paredes variam entre 3 tons, sempre o mesmo por célula, com juntas desencontradas", () => {
    const tones = everyCell().map(([x, y]) => wallTone(x, y));
    expect(new Set(tones)).toEqual(new Set([0, 1, 2]));
    // Nenhum tom domina: cada um fica entre 25% e 42% das células.
    for (const tone of [0, 1, 2]) {
      const share = tones.filter((t) => t === tone).length / tones.length;
      expect(share).toBeGreaterThan(0.25);
      expect(share).toBeLessThan(0.42);
    }
    expect(wallTone(10, 20)).toBe(wallTone(10, 20));
    const seams = new Set(everyCell().slice(0, 500).map(([x, y]) => blockSeam(x, y)));
    expect(seams.size).toBeGreaterThan(3);
  });
});
