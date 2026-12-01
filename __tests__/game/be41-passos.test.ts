import { MOVE_STEP_MS } from "@/app/game/body";
import { startKnockback, stepKnockbacks } from "@/app/game/knockback";
import { drainSounds, soundsHeardBy } from "@/app/game/sound";
import type { Cave } from "@/app/types/cave";
import { place, setCell, walkCell, type StepDirection } from "@/test-utils/cave-fixture";
import { inNoMansLand } from "@/test-utils/no-mans-land";

const passos = (cave: Cave) => drainSounds(cave).filter((sound) => sound.key === "passo");

let clock = 1000;
function walk(cave: Cave, id: string, direction: StepDirection, cells: number) {
  for (let i = 0; i < cells; i++) {
    walkCell(cave, id, direction, clock);
    clock += 4 * MOVE_STEP_MS;
  }
}

describe("be41 — passos", () => {
  it("@spec:AC-417 andar 3 células registra 3 passos, cada um onde o jogador estava", () => {
    const { cave, p1 } = inNoMansLand();
    place(p1, 20, 4);
    drainSounds(cave);

    walk(cave, "p1", "right", 3);
    const eventos = passos(cave);
    expect(eventos.map((s) => s.position)).toEqual([
      { x: 21, y: 4 },
      { x: 22, y: 4 },
      { x: 23, y: 4 },
    ]);
  });

  it("@spec:AC-417 encostado na parede, no dash e no empurrão da explosão não há passo", () => {
    const { cave, p1 } = inNoMansLand();
    place(p1, 20, 4);
    setCell(cave.map, 21, 4, "X");
    drainSounds(cave);
    walk(cave, "p1", "right", 2);
    expect(p1.position).toEqual({ x: 20, y: 4 });
    expect(passos(cave)).toEqual([]);

    // Empurrão: anda sozinho 3 células sem passo.
    startKnockback(p1, { x: -1, y: 0 }, 3, clock);
    for (let t = 0; t < 10; t++) stepKnockbacks(cave, (clock += 100));
    expect(p1.position.x).toBeLessThan(20);
    expect(passos(cave)).toEqual([]);

    // Durante o dash o pedido de andar é recusado.
    p1.dashing = { step: { x: 1, y: 0 }, stepsLeft: 3, nextStepAt: clock + 1000 } as never;
    walk(cave, "p1", "left", 1);
    expect(passos(cave)).toEqual([]);
  });

  it("@spec:AC-418 o passo chega a quem está a até 5 células, mesmo atrás de parede, e não a 6", () => {
    const { cave, p1 } = inNoMansLand();
    place(p1, 20, 4);
    setCell(cave.map, 22, 4, "X"); // parede entre quem anda e quem ouve
    drainSounds(cave);
    walk(cave, "p1", "left", 1); // passo em (19,4)
    const eventos = drainSounds(cave);

    const ouvidos = (x: number, y = 4) => soundsHeardBy(eventos, { x, y }, "inimigo").filter((s) => s.key === "passo");
    expect(ouvidos(24)).toHaveLength(1); // 5 células, com a parede no meio
    expect(ouvidos(19, 9)).toHaveLength(1); // 5 células para baixo
    expect(ouvidos(25)).toEqual([]); // 6 células
    expect(ouvidos(19, 10)).toEqual([]);
  });
});
