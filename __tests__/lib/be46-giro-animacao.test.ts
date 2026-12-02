import { SPIN_TURN_MS, spinPose } from "@/app/lib/actor-pose";
import { createWhirl, placeWhirl, WHIRL_RADIUS } from "@/app/lib/axe-whirl";

// Um Graphics de mentira que só anota o que foi desenhado.
class FakeGraphics {
  calls: { name: string; args: unknown[] }[] = [];
  visible = true;
  zIndex = 0;
  rotation = 0;
  position = { set: (x: number, y: number) => this.calls.push({ name: "position", args: [x, y] }) };
  private record(name: string, args: unknown[]) {
    this.calls.push({ name, args });
    return this;
  }
  circle(...args: unknown[]) { return this.record("circle", args); }
  arc(...args: unknown[]) { return this.record("arc", args); }
  fill(...args: unknown[]) { return this.record("fill", args); }
  stroke(...args: unknown[]) { return this.record("stroke", args); }
}

const PIXI = { Graphics: FakeGraphics } as unknown as typeof import("pixi.js");

describe("be46 — animação do giro do machado", () => {
  it("@spec:AC-472 o rastro tem raio de 2 blocos, mostra a área atingida e gira mais rápido", () => {
    expect(WHIRL_RADIUS).toBe(32);
    const whirl = createWhirl(PIXI) as unknown as FakeGraphics;
    // A área atingida: um disco preenchido do tamanho do alcance.
    const areaIndex = whirl.calls.findIndex((call) => call.name === "circle" && call.args[2] === 32);
    expect(areaIndex).toBeGreaterThanOrEqual(0);
    expect(whirl.calls[areaIndex + 1].name).toBe("fill");
    // Nenhum arco passa do alcance.
    const arcs = whirl.calls.filter((call) => call.name === "arc");
    expect(arcs.length).toBeGreaterThan(0);
    expect(arcs.every((call) => (call.args[2] as number) <= 32)).toBe(true);
    // Uma volta em menos de 340 ms (o antigo).
    expect(SPIN_TURN_MS).toBeLessThan(340);
    expect(spinPose(SPIN_TURN_MS / 2).angle).toBeCloseTo(180);

    placeWhirl(whirl as never, { angle: 90 });
    expect(whirl.visible).toBe(true);
    expect(whirl.rotation).toBeCloseTo(Math.PI / 2);
    placeWhirl(whirl as never, null);
    expect(whirl.visible).toBe(false);
  });
});
