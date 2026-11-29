import { CELLS_PER_SECOND, MOVE_STEP_MS } from "@/app/game/body";
import { place, setCell, setup, step } from "@/test-utils/cave-fixture";

// Corredor livre na linha y = 7 (abaixo da base vermelha do fixture).
function corridor() {
  const { cave, p1 } = setup();
  place(p1, 1, 7);
  for (let x = 1; x < cave.map.width - 1; x++) setCell(cave.map, x, 7, ".");
  return { cave, p1 };
}

// Atraso de rede de 0 a 20 ms, sempre o mesmo para o mesmo envio.
const jitter = (i: number) => (i * 7919) % 21;

// Movimento livre (d5c249f): 5 células por segundo, em passos de 1/4 de célula.
describe("passo fluido", () => {
  it("@spec:AC-112 segurar uma direção anda no ritmo certo mesmo com atraso de rede", () => {
    const { cave, p1 } = corridor();
    // O navegador manda um passo a cada 50 ms; cada envio chega com atraso diferente.
    const results = Array.from({ length: 20 }, (_, i) => step(cave, "p1", "right", 1000 + i * MOVE_STEP_MS + jitter(i)));
    // Nenhum pedido é perdido pelo atraso: os passos guardados cobrem a diferença.
    expect(results.every((result) => result === "moved")).toBe(true);
    expect(p1.exact.x).toBeCloseTo(1 + (20 * MOVE_STEP_MS * CELLS_PER_SECOND) / 1000);
  });

  it("@spec:AC-113 andar não passa de 5 células por segundo", () => {
    const { cave, p1 } = corridor();
    let walked = 0;
    for (let now = 1000; now < 3000; now += 10) {
      const before = p1.exact.x;
      step(cave, "p1", "right", now);
      walked += p1.exact.x - before;
      place(p1, 1, 7); // o mapa de teste é curto: volta ao começo do corredor
    }
    // 2 s a 5 células/s, mais o primeiro lote de 4 passos guardados (1 célula).
    expect(walked).toBeLessThanOrEqual(2 * CELLS_PER_SECOND + 1 + 1e-9);
    expect(walked).toBeGreaterThanOrEqual(2 * CELLS_PER_SECOND);
  });
});
