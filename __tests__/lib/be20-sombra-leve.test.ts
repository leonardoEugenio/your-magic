import type { Visibility } from "@/app/lib/cave-light";
import { createLightPixels, darkness, LIGHT_HEIGHT, LIGHT_WIDTH, LIT_DARKNESS, writeLightAlphas } from "@/app/lib/light-map";
import { MAP_HEIGHT, MAP_WIDTH, VIEW_HEIGHT, VIEW_WIDTH } from "@/app/types/cave";

const origin = { x: 70, y: 20 };
const insideWindow = (x: number, y: number) =>
  x >= origin.x && x < origin.x + VIEW_WIDTH && y >= origin.y && y < origin.y + VIEW_HEIGHT;
// Janela visível; a metade esquerda do mapa explorada; o resto desconhecido.
const visibility = (x: number, y: number): Visibility => {
  if (insideWindow(x, y)) return "visivel";
  return x < MAP_WIDTH / 2 ? "explorado" : "desconhecido";
};
const isLit = (x: number, y: number) => x === 120 && y === 40;

describe("be20 sombra leve", () => {
  it("@spec:AC-234 a sombra tem um pixel por célula do mapa, com a mesma escuridão de antes", () => {
    expect(LIGHT_WIDTH).toBe(MAP_WIDTH);
    expect(LIGHT_HEIGHT).toBe(MAP_HEIGHT);
    const pixels = createLightPixels(0x0b0710);
    expect(pixels.length).toBe(160 * 60 * 4);
    writeLightAlphas(pixels, origin, visibility, isLit);
    for (let y = 0; y < MAP_HEIGHT; y++) {
      for (let x = 0; x < MAP_WIDTH; x++) {
        const dark = darkness(visibility(x, y), x - origin.x, y - origin.y);
        const expected = isLit(x, y) ? Math.min(dark, LIT_DARKNESS) : dark;
        expect(pixels[(y * MAP_WIDTH + x) * 4 + 3]).toBe(Math.round(expected * 255));
      }
    }
    // A cor não muda ao escrever o alfa.
    expect([pixels[0], pixels[1], pixels[2]]).toEqual([0x0b, 0x07, 0x10]);
  });

  it("@spec:AC-235 calcular a sombra leva menos de 5 ms em média", () => {
    const pixels = createLightPixels(0x0b0710);
    const lit = new Set(["120,40", "121,40"]);
    const run = () => writeLightAlphas(pixels, origin, visibility, (x, y) => lit.has(`${x},${y}`));
    for (let i = 0; i < 20; i++) run(); // aquecimento
    const runs = 100;
    const start = performance.now();
    for (let i = 0; i < runs; i++) run();
    expect((performance.now() - start) / runs).toBeLessThan(5);
  });
});
