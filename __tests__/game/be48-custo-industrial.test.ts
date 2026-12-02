import { buyItem, shopItem } from "@/app/game/shop";
import { createCave, spawnPlayer } from "@/app/game/cave";
import { generateMap } from "@/app/game/map";
import type { ShopItemId } from "@/app/types/shop";

// p1 em cima da loja da própria casa, com materiais de sobra.
function atShop(industrial: number) {
  const cave = createCave(generateMap(42));
  const p1 = spawnPlayer(cave, "p1", "merlin", "vermelho");
  const house = cave.houses.find((candidate) => candidate.team === "vermelho")!;
  p1.position = { ...house.shop };
  p1.exact = { ...house.shop };
  p1.points = 100;
  p1.industrial = industrial;
  return { cave, p1 };
}

// be52: a Espada e o Machado saíram da lista (custam só matéria).
const WEAPONS: ShopItemId[] = ["pistola", "shotgun", "sniper"];

describe("be48 — armas custam material industrial", () => {
  it.each(WEAPONS)("@spec:AC-481 %s custa 5 de material industrial", (id) => {
    expect(shopItem(id).weapon.industrialPrice).toBe(5);

    const poor = atShop(4);
    expect(buyItem(poor.cave, "p1", id)).toBe("no-industrial");
    expect(poor.p1.points).toBe(100);
    expect(poor.p1.industrial).toBe(4);

    const rich = atShop(5);
    expect(buyItem(rich.cave, "p1", id)).toBe("bought");
    expect(rich.p1.points).toBe(100 - shopItem(id).weapon.price);
    expect(rich.p1.industrial).toBe(0);
  });

  it("@spec:AC-482 o Arco continua sem material industrial", () => {
    const { cave, p1 } = atShop(0);
    expect(shopItem("arco").weapon.industrialPrice ?? 0).toBe(0);
    expect(buyItem(cave, "p1", "arco")).toBe("bought");
    expect(p1.points).toBe(100 - shopItem("arco").weapon.price);
  });
});
