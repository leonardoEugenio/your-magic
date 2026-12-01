import { attack, move, selectSlot } from "@/app/game/cave";
import { detonate } from "@/app/game/charge";
import { MINER_CAPACITY, placeBattery, PRODUCE_MS, stepMiner } from "@/app/game/miner";
import { stepProjectiles } from "@/app/game/projectile";
import { buyItem } from "@/app/game/shop";
import { normalizeWeapon } from "@/app/game/weapon";
import { punchValues } from "@/app/lib/weapon-schema";
import { STARTING_PUNCH } from "@/app/types/cave";
import type { Weapon } from "@/app/types/weapon";
import { getCell, place } from "@/test-utils/cave-fixture";
import { inNoMansLand, punches } from "@/test-utils/no-mans-land";

describe("be19 — mineradora", () => {
  // Bateria (510de63): a mineradora só produz ligada, 1 minério industrial a cada
  // PRODUCE_MS, guarda até MINER_CAPACITY e entrega a quem está no ferro-velho (8 × 8 em volta dela).
  function withBattery(now: number) {
    const ctx = inNoMansLand();
    place(ctx.p1, 60, 6); // no encaixe da bateria, embaixo da mineradora
    ctx.p1.slots[1] = { weapon: { ...STARTING_PUNCH, name: "Bateria", battery: true }, progress: 0, ammo: 0 };
    expect(placeBattery(ctx.cave, ctx.p1, now)).toBe("placed");
    return ctx;
  }

  it("@spec:AC-220 desligada não produz; ligada, dá 1 minério a cada 5 s a quem está no ferro-velho", () => {
    const { cave, p1 } = inNoMansLand();
    stepMiner(cave, 1000);
    expect(stepMiner(cave, 1000 + 10 * PRODUCE_MS)).toBe(false);
    expect(p1.industrial).toBe(0);

    const on = withBattery(1000);
    stepMiner(on.cave, 1000 + PRODUCE_MS - 1);
    expect(on.p1.industrial).toBe(0);
    stepMiner(on.cave, 1000 + PRODUCE_MS);
    expect(on.p1.industrial).toBe(1);
    stepMiner(on.cave, 1000 + 3 * PRODUCE_MS);
    expect(on.p1.industrial).toBe(3);
  });

  it("@spec:AC-220 sem ninguém no ferro-velho ela guarda no máximo 5", () => {
    const { cave, p1 } = withBattery(1000);
    place(p1, 50, 4); // fora do ferro-velho
    stepMiner(cave, 1000 + 20 * PRODUCE_MS);
    expect(p1.industrial).toBe(0);
    place(p1, 59, 4);
    stepMiner(cave, 1000 + 20 * PRODUCE_MS + 1);
    expect(p1.industrial).toBe(MINER_CAPACITY);
    expect(MINER_CAPACITY).toBe(5);
  });

  it("@spec:AC-220 só quem está no ferro-velho recebe", () => {
    const { cave, p1 } = withBattery(1000);
    const yard = cave.map.yard!;
    place(p1, yard.x - 1, 4); // uma célula fora da área
    stepMiner(cave, 1000 + 5 * PRODUCE_MS);
    expect(p1.industrial).toBe(0);
    place(p1, yard.x, 4); // na borda da área
    stepMiner(cave, 1000 + 5 * PRODUCE_MS + 1);
    expect(p1.industrial).toBe(5);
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
