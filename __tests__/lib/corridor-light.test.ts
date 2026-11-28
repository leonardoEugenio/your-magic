import { darkness, LIGHT_MARGIN, LIGHT_WIDTH, lightAlphas, MEMORY_DARKNESS } from "@/app/lib/light-map";
import { straightCorridorTo, type Known } from "@/app/lib/tile-knowledge";
import { VIEW_HEIGHT, VIEW_WIDTH } from "@/app/types/cave";

const CENTER_X = Math.floor(VIEW_WIDTH / 2);
const CENTER_Y = Math.floor(VIEW_HEIGHT / 2);
const at = (alphas: Float32Array, x: number, y: number) => alphas[(y + LIGHT_MARGIN) * LIGHT_WIDTH + x + LIGHT_MARGIN];

describe("luz em corredores retos", () => {
  it("@spec:AC-208 clareia a bandeira a 22 células pelo corredor explorado", () => {
    const flagX = CENTER_X + 22;
    const flagY = CENTER_Y;
    const alphas = lightAlphas(
      () => "explorado",
      () => false,
      (x, y) => x === flagX && y === flagY,
    );

    expect(at(alphas, flagX, flagY)).toBeLessThan(MEMORY_DARKNESS);
    expect(at(alphas, flagX, flagY + 1)).toBeCloseTo(MEMORY_DARKNESS);
  });

  it("@spec:AC-209 não clareia terreno desconhecido mesmo que a rota fosse corredor", () => {
    const x = CENTER_X + 22;
    const y = CENTER_Y;
    const alphas = lightAlphas(
      (cx, cy) => cx === x && cy === y ? "desconhecido" : "explorado",
      () => false,
      (cx, cy) => cx === x && cy === y,
    );

    expect(at(alphas, x, y)).toBe(1);
  });

  it("@spec:AC-209 reconhece um corredor conhecido, mas para em parede ou área desconhecida", () => {
    const cells = new Map<string, "#" | ".">();
    for (let x = 0; x <= 22; x++) {
      cells.set(`${x},10`, ".");
      cells.set(`${x},8`, "#");
      cells.set(`${x},12`, "#");
      cells.set(`${x},9`, ".");
      cells.set(`${x},11`, ".");
    }
    const known: Known = (x, y) => cells.get(`${x},${y}`);
    const from = { x: 0, y: 10 };
    const flag = { x: 22, y: 10 };
    expect(straightCorridorTo(known, from, flag)).toBe(true);
    expect(straightCorridorTo(known, from, { x: 22, y: 11 })).toBe(false);

    cells.set("12,10", "#");
    expect(straightCorridorTo(known, from, flag)).toBe(false);
    cells.delete("12,10");
    expect(straightCorridorTo(known, from, flag)).toBe(false);
    expect(darkness("desconhecido", flag.x, flag.y, true)).toBe(1);
  });
});
