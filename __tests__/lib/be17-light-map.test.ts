import { darkness, LIGHT_MARGIN, LIGHT_WIDTH, lightAlphas, LIT_DARKNESS } from "@/app/lib/light-map";
import { VIEW_HEIGHT, VIEW_WIDTH } from "@/app/types/cave";

const CENTER_X = Math.floor(VIEW_WIDTH / 2);
const CENTER_Y = Math.floor(VIEW_HEIGHT / 2);
const at = (alphas: Float32Array, x: number, y: number) => alphas[(y + LIGHT_MARGIN) * LIGHT_WIDTH + x + LIGHT_MARGIN];

describe("be17 sombra com luz externa", () => {
  it("@spec:AC-188 célula iluminada longe fica clara e as outras continuam escuras", () => {
    const x = CENTER_X + 9;
    const y = CENTER_Y;
    const visibility = () => "desconhecido" as const;
    const base = lightAlphas(visibility);
    const lit = lightAlphas(visibility, (cx, cy) => cx === x && cy === y);
    expect(at(base, x, y)).toBe(1);
    expect(at(lit, x, y)).toBeLessThanOrEqual(Math.fround(LIT_DARKNESS));
    expect(at(lit, x + 1, y)).toBe(darkness("desconhecido", x + 1, y));
    expect(at(lit, x - 1, y)).toBe(1);
  });
});
