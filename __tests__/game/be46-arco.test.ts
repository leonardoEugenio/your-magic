import { attack, selectSlot, spawnPlayer } from "@/app/game/cave";
import { releaseDraw, setDrawing } from "@/app/game/draw";
import { stepProjectiles } from "@/app/game/projectile";
import { SHOP_ITEMS } from "@/app/game/shop";
import { setCell, setup } from "@/test-utils/cave-fixture";

const bow = () => SHOP_ITEMS.find((item) => item.id === "arco")!.weapon;

describe("be46 — Arco mais forte e mais rápido de puxar", () => {
  it("@spec:AC-480 a flecha tira 35 e a corda fica meio puxada aos 250 ms e no máximo aos 650 ms", () => {
    const { cave, p1 } = setup();
    cave.structures.clear();
    cave.houses = [];
    p1.position = { x: 6, y: 3 };
    p1.exact = { x: 6, y: 3 };
    for (let x = 7; x < 19; x++) setCell(cave.map, x, 3, ".");
    p1.slots[1] = { weapon: bow(), progress: bow().price, ammo: 1 };
    selectSlot(cave, "p1", 1);
    const target = spawnPlayer(cave, "a", "a", "azul");
    target.position = { x: 9, y: 3 };
    target.exact = { x: 9, y: 3 };
    expect(attack(cave, "p1", 1000, 0)).toBe("shot");
    stepProjectiles(cave, 3000);
    expect(target.health).toBe(65);

    const levelAt = (held: number) => {
      setDrawing(p1, true, 0);
      return releaseDraw(p1, bow(), held);
    };
    expect(levelAt(249)?.range).toBe(0.5);
    expect(levelAt(250)?.range).toBe(1);
    expect(levelAt(649)?.range).toBe(1);
    expect(levelAt(650)?.range).toBe(1.5);
  });
});
