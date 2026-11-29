import { lightLevel, PENUMBRA } from "@/app/lib/cave-light";
import { VISION_RADIUS } from "@/app/types/cave";

describe("luz da caverna", () => {
  it("@spec:AC-098 a luz é plena perto do jogador e cai suave até o limite da visão", () => {
    expect(lightLevel(0, 0)).toBe(1);
    expect(lightLevel(2, 2)).toBe(1);
    const ring = Array.from({ length: VISION_RADIUS - 2 }, (_, i) => lightLevel(i + 3, 0));
    // Nunca sobe e cada passo cai no máximo 0,15: sem degraus bruscos.
    for (let i = 1; i < ring.length; i++) {
      expect(ring[i]).toBeLessThanOrEqual(ring[i - 1]);
      expect(ring[i - 1] - ring[i]).toBeLessThanOrEqual(0.15);
    }
    // No limite da visão ainda é mais claro que a área explorada.
    expect(lightLevel(VISION_RADIUS, 0)).toBeGreaterThan(PENUMBRA);
    expect(lightLevel(VISION_RADIUS + 1, 0)).toBe(0);
  });
});
