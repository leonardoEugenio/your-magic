import { attack, move, selectSlot } from "@/app/game/cave";
import { detonate } from "@/app/game/charge";
import { placeBattery, PRODUCE_MS, stepMiner } from "@/app/game/miner";
import { stepProjectiles } from "@/app/game/projectile";
import { buyItem } from "@/app/game/shop";
import { normalizeWeapon } from "@/app/game/weapon";
import { punchValues } from "@/app/lib/weapon-schema";
import { STARTING_PUNCH } from "@/app/types/cave";
import type { Weapon } from "@/app/types/weapon";
import { getCell, place } from "@/test-utils/cave-fixture";
import { inNoMansLand, punches } from "@/test-utils/no-mans-land";

describe("be19 — mineradora", () => {
  // Bateria (510de63): a mineradora só trabalha ligada. Desde o be51 ela não entrega mais 1 minério a
  // cada 5 s: o prêmio sai de uma vez no fim do evento de permanência (__tests__/game/be51-evento-mineradora.test.ts).
  it("@spec:AC-220 desligada não dá nada; ligada, não entrega minério aos poucos (o prêmio é do evento do be51)", () => {
    const { cave, p1 } = inNoMansLand();
    stepMiner(cave, 1000);
    expect(stepMiner(cave, 1000 + 10 * PRODUCE_MS)).toBe(false);
    expect(p1.industrial).toBe(0);

    const on = inNoMansLand();
    place(on.p1, 60, 6); // no encaixe da bateria, embaixo da mineradora
    expect(placeBattery(on.cave, on.p1, 1000)).toBe("placed");
    for (let t = 1000; t <= 1000 + 5 * PRODUCE_MS; t += 1000) stepMiner(on.cave, t);
    expect(on.p1.industrial).toBe(0);
    expect(on.cave.miner?.battery).not.toBeNull();
  });

  it("@spec:AC-221 andar contra a mineradora, socos e Picareta não a quebram e o jogador não atravessa", () => {
    const { cave, p1 } = inNoMansLand();
    for (let step = 0; step < 20; step++) move(cave, "p1", 1, 0, 1000 + step * 100);
    expect(p1.exact.x).toBeLessThan(60);
    punches(cave, 6);
    p1.points = 6;
    expect(buyItem(cave, "p1", "picareta")).toBe("bought");
    for (let hit = 1; hit <= 4; hit++) attack(cave, "p1", 10_000 + hit * 1000, 0);
    expect(getCell(cave.map, 60, 4)).toBe("M");
  });

  it("@spec:AC-221 tiro e C4 não quebram a mineradora", () => {
    const { cave, p1 } = inNoMansLand();
    const explosive = { ...punchValues(), weapon_type: "projetil", damage: 5, explosion_enabled: true, explosion_radius: 2, ammo_capacity: 3 };
    const gun = { ...normalizeWeapon({ ...explosive, name: "Canhão" }), price: 1 } as Weapon;
    p1.slots[1] = { weapon: gun, progress: 1, ammo: 3 };
    p1.slots[2] = { weapon: { ...gun, name: "C4", plantable: true }, progress: 1, ammo: 3 };

    selectSlot(cave, "p1", 1);
    expect(attack(cave, "p1", 1000, 0)).toBe("shot");
    stepProjectiles(cave, 5000);
    selectSlot(cave, "p1", 2);
    expect(attack(cave, "p1", 6000, 0)).toBe("planted");
    detonate(cave, "p1", 6100);
    expect(getCell(cave.map, 60, 4)).toBe("M");
  });
});
