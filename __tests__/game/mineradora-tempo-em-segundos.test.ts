import { minerTimer, placeBattery, remainingSeconds, stepMiner } from "@/app/game/miner";
import { buildView } from "@/app/game/vision";
import { STARTING_PUNCH } from "@/app/types/cave";
import { place } from "@/test-utils/cave-fixture";
import { inNoMansLand } from "@/test-utils/no-mans-land";

// Com a mineradora ligada, o tempo que falta vai na view arredondado no segundo:
// views seguidas no mesmo segundo saem iguais e o servidor não as manda de novo.
describe("tempo da mineradora em segundos", () => {
  it("arredonda para cima no segundo e nunca fica negativo", () => {
    expect(remainingSeconds(10_000, 9_999)).toBe(1000);
    expect(remainingSeconds(10_000, 9_000)).toBe(1000);
    expect(remainingSeconds(10_000, 8_999)).toBe(2000);
    expect(remainingSeconds(10_000, 12_000)).toBe(0);
  });

  it("duas views no mesmo segundo trazem o mesmo tempo da mineradora", () => {
    const { cave, p1 } = inNoMansLand();
    place(p1, 60, 6);
    p1.slots[1] = { weapon: { ...STARTING_PUNCH, name: "Bateria", battery: true }, progress: 0, ammo: 0 };
    expect(placeBattery(cave, p1, 1000)).toBe("placed");

    stepMiner(cave, 2050);
    const first = buildView(cave, "p1", 2050);
    stepMiner(cave, 2100);
    const second = buildView(cave, "p1", 2100);
    expect(second.minerTimer).toEqual(first.minerTimer);
    expect(second.miner).toEqual(first.miner);
    expect(minerTimer(cave, 2100)?.remainingMs).toBe(299_000);
  });
});
