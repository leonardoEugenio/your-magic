import { attack } from "@/app/game/cave";
import { stepAutoReloads } from "@/app/game/projectile";
import { buyItem } from "@/app/game/shop";
import { setCell, setup } from "@/test-utils/cave-fixture";

describe("be22 — Arco mais lento", () => {
  it("@spec:AC-260 o Arco só dispara de novo aos 600 ms, quando a flecha já voltou", () => {
    const { cave, p1 } = setup();
    // Sem as casas: corredor livre à direita, na linha 3.
    cave.structures.clear();
    cave.houses = [];
    p1.position = { x: 6, y: 3 };
    p1.exact = { x: 6, y: 3 };
    for (let x = 7; x < 19; x++) setCell(cave.map, x, 3, ".");
    p1.points = 20;
    expect(buyItem(cave, "p1", "arco")).toBe("bought");

    expect(attack(cave, "p1", 1000, 0)).toBe("shot");
    stepAutoReloads(cave, 1599);
    expect(attack(cave, "p1", 1599, 0)).not.toBe("shot");
    stepAutoReloads(cave, 1600);
    expect(p1.slots[1]?.ammo).toBe(1);
    expect(attack(cave, "p1", 1600, 0)).toBe("shot");
  });
});
