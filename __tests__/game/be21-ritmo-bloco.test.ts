import { attack, move } from "@/app/game/cave";
import { PUNCH_BLOCK_COOLDOWN_MS } from "@/app/game/melee";
import { SHOP_ITEMS } from "@/app/game/shop";
import { getCell, setCell, setup } from "@/test-utils/cave-fixture";
import { isReady } from "@/app/types/weapon";
import { STARTING_PUNCH } from "@/app/types/cave";

const picareta = SHOP_ITEMS.find((item) => item.id === "picareta")!.weapon;

describe("ritmo em bloco (be21)", () => {
  it("@spec:AC-241 depois de acertar um bloco, o soco espera 300 ms — o mesmo intervalo da Picareta", () => {
    expect(PUNCH_BLOCK_COOLDOWN_MS).toBe(300);
    expect(PUNCH_BLOCK_COOLDOWN_MS).toBe(picareta.cooldown);

    const { cave, p1 } = setup();
    // (6,4) é parede logo à direita da base vermelha (miolo 2..6).
    p1.position = { x: 6, y: 4 };
    p1.exact = { x: 6, y: 4 };
    expect(attack(cave, "p1", 1000, 0)).toBe("cracked");
    expect(attack(cave, "p1", 1100, 0)).toBe("too-soon");
    expect(attack(cave, "p1", 1299, 0)).toBe("too-soon");
    expect(getCell(cave.map, 7, 4)).toBe("#");
    expect(attack(cave, "p1", 1300, 0)).toBe("broke");
    expect(getCell(cave.map, 7, 4)).toBe(".");
  });

  it("@spec:AC-241 encostando, o soco em bloco espera o dobro (600 ms)", () => {
    const { cave, p1 } = setup();
    p1.position = { x: 2, y: 2 };
    p1.exact = { x: 2, y: 2 };
    setCell(cave.map, 2, 1, "#");
    expect(move(cave, "p1", 0, -1, 1000)).toBe("punched");
    expect(move(cave, "p1", 0, -1, 1500)).not.toBe("punched");
    expect(getCell(cave.map, 2, 1)).toBe("#");
    expect(move(cave, "p1", 0, -1, 1600)).toBe("punched");
    expect(getCell(cave.map, 2, 1)).toBe(".");
  });

  it("@spec:AC-241 no ar o soco segue com 100 ms", () => {
    const { cave, p1 } = setup();
    // Dentro da base vermelha (miolo 2..6): (3,3) acima é chão, golpe no ar.
    p1.position = { x: 3, y: 4 };
    p1.exact = { x: 3, y: 4 };
    expect(attack(cave, "p1", 1000, -90)).toBe("swung");
    expect(attack(cave, "p1", 1100, -90)).toBe("swung");
  });

  it("@spec:AC-242 a Picareta bate a cada 300 ms com o dobro do dano do soco: a parede roxa cai num golpe", () => {
    expect(picareta.cooldown).toBe(300);
    expect(picareta.damage).toBe(2 * STARTING_PUNCH.damage);
    const { cave, p1 } = setup();
    p1.slots[1] = { weapon: picareta, progress: picareta.price, ammo: 0 };
    expect(isReady(p1.slots[1]!)).toBe(true);
    p1.selectedSlot = 1;
    p1.position = { x: 6, y: 4 };
    p1.exact = { x: 6, y: 4 };
    expect(attack(cave, "p1", 1000, 0)).toBe("broke");
    expect(getCell(cave.map, 7, 4)).toBe(".");
    // Um bloco por golpe, como o soco: as vizinhas ficam inteiras.
    expect(getCell(cave.map, 8, 4)).toBe("#");
    expect(getCell(cave.map, 7, 5)).toBe("#");
    expect(attack(cave, "p1", 1299, 0)).toBe("too-soon");
    expect(attack(cave, "p1", 1300, 0)).not.toBe("too-soon");
  });
});
