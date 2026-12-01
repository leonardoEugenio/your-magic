import { advance, createMover, setTarget } from "@/app/lib/smooth-motion";

// Views do servidor chegando em intervalos irregulares (rede oscilando),
// uma célula a mais por view, no ritmo do servidor (5 células/s: uma a cada
// ~200 ms, movimento livre); quadros de 16 ms (60 Hz).
function walkWithJitter(arrivals: number[]) {
  const mover = createMover(0, 0);
  const positions: number[] = [];
  let next = 0;
  let target = 0;
  for (let time = 0; time <= arrivals.at(-1)! + 400; time += 16) {
    while (next < arrivals.length && arrivals[next] <= time) {
      target += 1;
      setTarget(mover, target, 0);
      next++;
    }
    advance(mover, 16);
    positions.push(mover.x);
  }
  return { positions, target };
}

describe("movimento liso", () => {
  it("com a rede oscilando, nunca volta nem pula mais que meia célula por quadro", () => {
    const gaps = [120, 280, 140, 260, 180, 220, 120, 280, 200, 160];
    const arrivals = gaps.map((_, i) => gaps.slice(0, i + 1).reduce((a, b) => a + b, 0));
    const { positions, target } = walkWithJitter(arrivals);
    for (let i = 1; i < positions.length; i++) {
      const delta = positions[i] - positions[i - 1];
      expect(delta).toBeGreaterThanOrEqual(0);
      expect(delta).toBeLessThanOrEqual(0.5);
    }
    expect(positions.at(-1)).toBe(target);
  });

  it("chega na última célula em até 150 ms depois de a última view chegar", () => {
    const mover = createMover(0, 0);
    setTarget(mover, 1, 0);
    advance(mover, 16);
    setTarget(mover, 2, 0); // view seguinte chega cedo: fica mais de 1 célula atrás
    for (let elapsed = 0; elapsed < 150; elapsed += 16) advance(mover, 16);
    expect(mover.x).toBe(2);
  });

  it("um quadro longo (aba voltando do fundo) não vira um salto", () => {
    const mover = createMover(0, 0);
    setTarget(mover, 1, 0);
    advance(mover, 2000);
    expect(mover.x).toBeLessThanOrEqual(0.5);
  });
});
