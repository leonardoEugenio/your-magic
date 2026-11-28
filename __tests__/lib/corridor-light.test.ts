import { lightLevel } from "@/app/lib/cave-light";
import { darkness } from "@/app/lib/light-map";

describe("luz de visão sem limite", () => {
  it("@spec:AC-208 mantém luz visível além do antigo alcance", () => {
    expect(lightLevel(30, 0, true)).toBeGreaterThan(0);
    expect(darkness("visivel", 40, 9)).toBeLessThan(1);
  });

  it("@spec:AC-209 terreno explorado sem linha de visão permanece na penumbra", () => {
    expect(darkness("explorado", 40, 9)).toBeCloseTo(0.7);
    expect(darkness("desconhecido", 40, 9)).toBe(1);
  });
});
