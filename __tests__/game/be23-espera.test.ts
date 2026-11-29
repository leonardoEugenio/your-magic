import { attack } from "@/app/game/cave";
import { reload } from "@/app/game/projectile";
import { buyItem } from "@/app/game/shop";
import { buildView } from "@/app/game/vision";
import { getCell, setCell, setup } from "@/test-utils/cave-fixture";

function corridor() {
  const { cave, p1 } = setup();
  cave.structures.clear();
  cave.houses = [];
  p1.position = { x: 6, y: 3 };
  p1.exact = { x: 6, y: 3 };
  for (let x = 7; x < 19; x++) setCell(cave.map, x, 3, ".");
  p1.points = 40;
  return { cave, p1 };
}

describe("be23 — espera da arma na view", () => {
  it("@spec:AC-265 depois de atacar, a view traz quanto falta do intervalo e o total", () => {
    const { cave } = corridor();
    expect(buyItem(cave, "p1", "pistola")).toBe("bought");
    expect(attack(cave, "p1", 1000, 0)).toBe("shot");
    expect(buildView(cave, "p1", 1100).weaponWait).toEqual({ remainingMs: 350, totalMs: 450 });
  });

  it("@spec:AC-265 recarregando, traz a recarga (a mais longa das esperas)", () => {
    const { cave } = corridor();
    buyItem(cave, "p1", "pistola");
    attack(cave, "p1", 1000, 0);
    expect(reload(cave, "p1", 1100)).toBe("reloaded");
    expect(buildView(cave, "p1", 1200).weaponWait).toEqual({ remainingMs: 500, totalMs: 600 });
  });

  it("@spec:AC-265 a flecha do Arco voltando sozinha conta como espera", () => {
    const { cave } = corridor();
    buyItem(cave, "p1", "arco");
    attack(cave, "p1", 1000, 0);
    expect(buildView(cave, "p1", 1200).weaponWait).toEqual({ remainingMs: 400, totalMs: 600 });
  });

  it("@spec:AC-265 o soco que acertou um bloco espera 300 ms", () => {
    const { cave, p1 } = setup();
    p1.position = { x: 6, y: 4 };
    p1.exact = { x: 6, y: 4 };
    expect(attack(cave, "p1", 1000, 0)).toBe("cracked");
    expect(getCell(cave.map, 7, 4)).toBe("#");
    expect(buildView(cave, "p1", 1100).weaponWait).toEqual({ remainingMs: 200, totalMs: 300 });
  });

  it("@spec:AC-265 sem espera nenhuma, a view não traz espera", () => {
    const { cave } = corridor();
    expect(buildView(cave, "p1", 5000).weaponWait).toBeUndefined();
    buyItem(cave, "p1", "pistola");
    attack(cave, "p1", 1000, 0);
    expect(buildView(cave, "p1", 1450).weaponWait).toBeUndefined();
  });
});
