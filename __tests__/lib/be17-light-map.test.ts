import { createLightPixels, darkness, LIGHT_HEIGHT, LIGHT_WIDTH, LIT_DARKNESS, writeLightAlphas } from "@/app/lib/light-map";
import { VIEW_HEIGHT, VIEW_WIDTH } from "@/app/types/cave";

const CENTER_X = Math.floor(VIEW_WIDTH / 2);
const CENTER_Y = Math.floor(VIEW_HEIGHT / 2);
const origin = { x: 60, y: 20 };
const alphaAt = (pixels: Uint8ClampedArray, x: number, y: number) => pixels[(y * LIGHT_WIDTH + x) * 4 + 3];
const byte = (alpha: number) => Math.round(alpha * 255);

describe("be17 sombra com luz externa", () => {
  it("@spec:AC-188 célula iluminada longe fica clara e as outras continuam escuras", () => {
    const x = origin.x + CENTER_X + 9;
    const y = origin.y + CENTER_Y;
    const visibility = () => "desconhecido" as const;
    const base = createLightPixels(0);
    const lit = createLightPixels(0);
    writeLightAlphas(base, origin, visibility);
    writeLightAlphas(lit, origin, visibility, (cx, cy) => cx === x && cy === y);
    expect(alphaAt(base, x, y)).toBe(255);
    expect(alphaAt(lit, x, y)).toBeLessThanOrEqual(byte(LIT_DARKNESS));
    expect(alphaAt(lit, x + 1, y)).toBe(byte(darkness("desconhecido", x + 1, y)));
    expect(alphaAt(lit, x - 1, y)).toBe(255);
    expect(LIGHT_HEIGHT).toBeGreaterThan(y);
  });
});
