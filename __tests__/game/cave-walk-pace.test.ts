import { move } from "@/app/game/cave";
import { setCell, setup } from "@/test-utils/cave-fixture";

// Corredor livre na linha y = 7 (abaixo da base vermelha do fixture).
function corridor() {
  const { cave, p1 } = setup();
  p1.position = { x: 1, y: 7 };
  for (let x = 1; x < cave.map.width - 1; x++) setCell(cave.map, x, 7, ".");
  return { cave, p1 };
}

// Atraso de rede de 0 a 20 ms, sempre o mesmo para o mesmo envio.
const jitter = (i: number) => (i * 7919) % 21;

describe("passo fluido", () => {
  it("@spec:AC-112 segurar uma direção dá um passo a cada 100 ms mesmo com atraso de rede", () => {
    const { cave, p1 } = corridor();
    const stepTimes: number[] = [];
    // O navegador reenvia a cada 50 ms; cada envio chega com atraso diferente.
    for (let i = 0; i < 20; i++) {
      const arrival = 1000 + i * 50 + jitter(i);
      const before = p1.steps;
      move(cave, "p1", "right", arrival);
      if (p1.steps > before) stepTimes.push(arrival);
    }
    expect(stepTimes).toHaveLength(10);
    const gaps = stepTimes.slice(1).map((t, i) => t - stepTimes[i]);
    expect(Math.max(...gaps)).toBeLessThanOrEqual(120);
  });

  it("@spec:AC-113 andar não passa de 10 passos por segundo", () => {
    const { cave, p1 } = corridor();
    for (let now = 1000; now < 3000; now += 10) {
      move(cave, "p1", "right", now);
      p1.position = { x: 1, y: 7 }; // o mapa de teste é curto: volta ao começo do corredor
    }
    expect(p1.steps).toBeLessThanOrEqual(21);
    expect(p1.steps).toBeGreaterThanOrEqual(20);
  });
});
