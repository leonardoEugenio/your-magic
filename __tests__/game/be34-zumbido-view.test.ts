import { BATTERY_MS, MINER_HUM_DELAY_MS, minerHumFor, placeBattery, stepMiner } from "@/app/game/miner";
import { buildView } from "@/app/game/vision";
import { STARTING_PUNCH } from "@/app/types/cave";
import { place } from "@/test-utils/cave-fixture";
import { inNoMansLand } from "@/test-utils/no-mans-land";

// Mineradora em (60,4) com a bateria encaixada em t = 1000.
function ligada() {
  const ctx = inNoMansLand();
  place(ctx.p1, 60, 6);
  ctx.p1.slots[1] = { weapon: { ...STARTING_PUNCH, name: "Bateria", battery: true }, progress: 0, ammo: 0 };
  expect(placeBattery(ctx.cave, ctx.p1, 1000)).toBe("placed");
  return ctx;
}

describe("be34 — zumbido da mineradora na view", () => {
  it("@spec:AC-338 com bateria, depois de 1,1 s, a view traz o zumbido com a posição relativa da mineradora", () => {
    const { cave, p1 } = ligada();
    expect(MINER_HUM_DELAY_MS).toBe(1100);
    expect(buildView(cave, "p1", 1000 + 1099).minerHum).toBeUndefined(); // ainda no som de partida
    expect(buildView(cave, "p1", 1000 + 1100).minerHum).toEqual({ dx: 0, dy: -2 });

    place(p1, 20, 4); // 40 células à esquerda: ainda ouve
    expect(minerHumFor(cave, p1, 5000)).toEqual({ dx: 40, dy: 0 });
  });

  it("@spec:AC-338 a 50 células ou mais, sem bateria ou depois de a bateria acabar, a view não traz o zumbido", () => {
    const { cave, p1 } = ligada();
    place(p1, 10, 4); // 50 células
    expect(minerHumFor(cave, p1, 5000)).toBeUndefined();
    place(p1, 11, 4); // 49
    expect(minerHumFor(cave, p1, 5000)).toEqual({ dx: 49, dy: 0 });

    expect(minerHumFor(cave, p1, 1000 + BATTERY_MS)).toBeUndefined();
    stepMiner(cave, 1000 + BATTERY_MS); // a bateria acaba e se autodestrói
    expect(buildView(cave, "p1", 1000 + BATTERY_MS + 10).minerHum).toBeUndefined();

    const desligada = inNoMansLand();
    expect(buildView(desligada.cave, "p1", 5000).minerHum).toBeUndefined();
  });

  it("@spec:AC-338 o passo da mineradora pede uma view nova quando o zumbido começa (uma vez)", () => {
    const { cave } = ligada();
    expect(stepMiner(cave, 1000 + 1000)).toBe(false);
    expect(stepMiner(cave, 1000 + 1100)).toBe(true);
    expect(stepMiner(cave, 1000 + 1200)).toBe(false);
  });
});
