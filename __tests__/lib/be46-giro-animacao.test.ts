import { SPIN_TURN_MS, spinPose } from "@/app/lib/actor-pose";
import { WHIRL_RADIUS, whirlFrame } from "@/app/lib/axe-whirl";
import { SHEETS } from "@/app/lib/sprites";

describe("be46 — animação do giro do machado", () => {
  it("@spec:AC-472 o rastro tem raio de 2 blocos, mostra a área atingida e gira mais rápido", () => {
    expect(WHIRL_RADIUS).toBe(32);
    // O redemoinho é pixel art: um quadro a cada 45° do giro, todos na folha, com o alcance cabendo dentro.
    for (let angle = 0; angle < 360; angle += 45) {
      const frame = SHEETS.efeitoMachado.frames[whirlFrame(angle)];
      expect(frame).toBeDefined();
      expect(frame.w / 2).toBeGreaterThanOrEqual(WHIRL_RADIUS);
    }
    expect(whirlFrame(0)).toBe("giro-0");
    expect(whirlFrame(90)).toBe("giro-2");
    expect(whirlFrame(-45)).toBe("giro-7");
    // Uma volta em menos de 340 ms (o antigo).
    expect(SPIN_TURN_MS).toBeLessThan(340);
    expect(spinPose(SPIN_TURN_MS / 2).angle).toBeCloseTo(180);
  });
});
