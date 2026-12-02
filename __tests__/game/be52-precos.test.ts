import { createCave, spawnPlayer } from "@/app/game/cave";
import { detonate } from "@/app/game/charge";
import { generateMap } from "@/app/game/map";
import { buyItem, shopItem } from "@/app/game/shop";
import { build, structureAt } from "@/app/game/structures";
import { newWarehouse } from "@/app/game/warehouse";
import type { Cave } from "@/app/types/cave";
import type { ShopItemId } from "@/app/types/shop";
import { STRUCTURES, type StructureType } from "@/app/types/structure";
import { place, setCell, setup } from "@/test-utils/cave-fixture";

// be52: Espada e Machado sem material industrial, Espada a 12, Muro a 5, Portão a 10 e 1 C4 colada derruba o muro.

// p1 em cima da loja da própria casa.
function atShop(points: number, industrial: number) {
  const cave = createCave(generateMap(42));
  const p1 = spawnPlayer(cave, "p1", "merlin", "vermelho");
  const house = cave.houses.find((candidate) => candidate.team === "vermelho")!;
  p1.position = { ...house.shop };
  p1.exact = { ...house.shop };
  p1.points = points;
  p1.industrial = industrial;
  return { cave, p1 };
}

describe("be52 — preços da loja", () => {
  it.each<ShopItemId>(["espada", "machado"])("@spec:AC-504 %s sai só com matéria", (id) => {
    const { cave, p1 } = atShop(100, 0);
    expect(shopItem(id).weapon.industrialPrice ?? 0).toBe(0);
    expect(buyItem(cave, "p1", id)).toBe("bought");
    expect(p1.points).toBe(100 - shopItem(id).weapon.price);
    expect(p1.industrial).toBe(0);
  });

  it("@spec:AC-505 a Espada custa 12 de matéria", () => {
    expect(shopItem("espada").weapon.price).toBe(12);

    const poor = atShop(11, 0);
    expect(buyItem(poor.cave, "p1", "espada")).toBe("no-matter");
    expect(poor.p1.points).toBe(11);

    const rich = atShop(12, 0);
    expect(buyItem(rich.cave, "p1", "espada")).toBe("bought");
    expect(rich.p1.points).toBe(0);
  });
});

describe("be52 — preços da construção", () => {
  it.each([
    ["muro", 5],
    ["portao", 10],
  ] as const)("@spec:AC-507 %s custa %i de matéria do armazém", (type, cost) => {
    expect(STRUCTURES[type].cost).toBe(cost);

    const { cave, p1 } = setup();
    const flag = cave.map.flags.vermelho;
    const warehouse = newWarehouse({ x: flag.x + 3, y: flag.y + 3 });
    cave.warehouses.vermelho = warehouse;
    place(p1, flag.x, flag.y);

    // Acha uma célula da base onde a única recusa é a falta de matéria.
    const around = [
      { x: flag.x + 1, y: flag.y },
      { x: flag.x - 1, y: flag.y },
      { x: flag.x, y: flag.y + 1 },
      { x: flag.x, y: flag.y - 1 },
    ];
    warehouse.points = cost - 1;
    const cell = around.find((candidate) => build(cave, "p1", type, candidate.x, candidate.y) === "no-matter")!;
    expect(cell).toBeDefined();
    expect(warehouse.points).toBe(cost - 1);

    warehouse.points = cost;
    expect(build(cave, "p1", type, cell.x, cell.y)).toBe("built");
    expect(warehouse.points).toBe(0);
  });
});

// Construção inimiga (azul) numa célula livre.
function putEnemy(cave: Cave, type: StructureType, x: number, y: number) {
  setCell(cave.map, x, y, ".");
  cave.structures.set(y * cave.map.width + x, { type, team: "azul", health: STRUCTURES[type].health, ownerId: "outro" });
}

describe("be52 — C4 contra o muro", () => {
  it("@spec:AC-508 1 C4 derruba só o muro de lado; o da diagonal, o portão e o muro a 2 blocos ficam de pé", () => {
    const { cave, p1 } = setup();
    place(p1, 6, 3);
    putEnemy(cave, "muro", 7, 3);
    putEnemy(cave, "muro", 7, 4);
    putEnemy(cave, "portao", 5, 3);
    putEnemy(cave, "muro", 6, 5);
    cave.charges.push({ id: 90_000, ownerId: "p1", position: { x: 6, y: 3 }, weapon: shopItem("c4").weapon });

    detonate(cave, "p1", 1000);

    expect(structureAt(cave, 7, 3)).toBeUndefined();
    expect(structureAt(cave, 7, 4)?.health).toBe(STRUCTURES.muro.health - 100);
    expect(structureAt(cave, 5, 3)?.health).toBe(STRUCTURES.portao.health - 100);
    expect(structureAt(cave, 6, 5)?.type).toBe("muro");
  });
});
