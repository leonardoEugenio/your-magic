import { attack } from "@/app/game/cave";
import { reload, stepAutoReloads } from "@/app/game/projectile";
import { buyItem } from "@/app/game/shop";
import { setCell, setup } from "@/test-utils/cave-fixture";

// Jogador em (6,3) mirando para a direita, num corredor livre até a rocha.
function armed(item: "pistola" | "arco", points: number) {
  const ctx = setup();
  ctx.p1.position = { x: 6, y: 3 };
  ctx.p1.exact = { x: 6, y: 3 };
  ctx.p1.facing = "right";
  for (let x = 7; x < 19; x++) setCell(ctx.cave.map, x, 3, ".");
  ctx.p1.points = points;
  expect(buyItem(ctx.cave, "p1", item)).toBe("bought");
  return ctx;
}

describe("be17 — Pistola de rajada e Arco mais lento", () => {
  it("@spec:AC-197 Pistola começa com 6 balas e só dispara de novo 150 ms depois", () => {
    const { cave, p1 } = armed("pistola", 14);
    expect(p1.slots[1]?.ammo).toBe(6);

    expect(attack(cave, "p1", 1000, 0)).toBe("shot");
    expect(attack(cave, "p1", 1100, 0)).toBe("too-soon");
    expect(attack(cave, "p1", 1150, 0)).toBe("shot");
    expect(p1.slots[1]?.ammo).toBe(4);
  });

  it("@spec:AC-198 recarga da Pistola (R) cobra a matéria, enche a carga e trava o disparo por 600 ms", () => {
    const { cave, p1 } = armed("pistola", 14 + 2);
    expect(attack(cave, "p1", 1000, 0)).toBe("shot");
    expect(p1.slots[1]?.ammo).toBe(5);

    expect(reload(cave, "p1", 2000)).toBe("reloaded");
    expect(p1.points).toBe(0);
    expect(p1.slots[1]?.ammo).toBe(6);

    expect(attack(cave, "p1", 2500, 0)).toBe("too-soon");
    expect(attack(cave, "p1", 2600, 0)).toBe("shot");
  });

  it("@spec:AC-200 a flecha do Arco volta sozinha só aos 300 ms, cobrando 1 de matéria", () => {
    const { cave, p1 } = armed("arco", 10 + 1);
    expect(p1.slots[1]?.ammo).toBe(1);

    expect(attack(cave, "p1", 1000, 0)).toBe("shot");
    expect(p1.slots[1]?.ammo).toBe(0);

    stepAutoReloads(cave, 1299);
    expect(p1.slots[1]?.ammo).toBe(0);
    expect(p1.points).toBe(1);

    stepAutoReloads(cave, 1300);
    expect(p1.slots[1]?.ammo).toBe(1);
    expect(p1.points).toBe(0);
  });
});
