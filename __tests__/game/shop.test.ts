import { attack } from "@/app/game/cave";
import { stepDashes } from "@/app/game/dash";
import { stepProjectiles } from "@/app/game/projectile";
import { SHOP_ITEMS, buyItem, shopItem } from "@/app/game/shop";
import { SHOP_ITEM_IDS } from "@/app/types/shop";
import { getCell, setCell, setup } from "@/test-utils/cave-fixture";

// Jogador em (6,3) virado para a direita, com corredor livre até `wallAt`.
function corridor(wallAt: number) {
  const ctx = setup();
  ctx.p1.position = { x: 6, y: 3 };
  ctx.p1.facing = "right";
  for (let x = 7; x < wallAt; x++) setCell(ctx.cave.map, x, 3, ".");
  setCell(ctx.cave.map, wallAt, 3, "#");
  return ctx;
}

describe("catálogo da loja", () => {
  it("tem os seis itens com os preços da tabela (a Bateria entrou com a mineradora)", () => {
    expect(SHOP_ITEMS.map((i) => i.id).sort()).toEqual([...SHOP_ITEM_IDS].sort());
    expect(SHOP_ITEMS.map((i) => i.weapon.price)).toEqual([6, 8, 10, 14, 50, 20]);
  });

  it("@spec:AC-137 comprar com saldo põe o item pronto no primeiro espaço livre, na mão, e desconta o preço", () => {
    const { cave, p1 } = corridor(9);
    p1.points = 8;

    expect(buyItem(cave, "p1", "picareta")).toBe("bought");
    expect(p1.slots[1]).toMatchObject({ progress: 6, weapon: { name: "Picareta", price: 6 } });
    expect(p1.selectedSlot).toBe(1);
    expect(p1.points).toBe(2);
    expect(p1.forges).toBe(1);
  });

  it("recusa sem saldo, sem espaço e jogador desconhecido, sem mudar nada", () => {
    const { cave, p1 } = corridor(9);
    p1.points = 5;
    expect(buyItem(cave, "p1", "picareta")).toBe("no-matter");
    expect(p1.points).toBe(5);

    p1.points = 50;
    p1.slots.fill(p1.slots[0]);
    expect(buyItem(cave, "p1", "picareta")).toBe("no-slot");
    expect(p1.points).toBe(50);

    expect(buyItem(cave, "ninguem", "picareta")).toBe("unknown-player");
  });

  it("@spec:AC-141 Picareta quebra a parede da frente no 1º golpe e dá 1 ponto", () => {
    const { cave, p1 } = corridor(7);
    p1.points = 6;
    buyItem(cave, "p1", "picareta");

    expect(attack(cave, "p1", 1000)).toBe("broke");
    expect(getCell(cave.map, 7, 3)).toBe(".");
    expect(p1.points).toBe(1);
  });

  it("@spec:AC-142 Espada alcança uma parede a 2 células e a racha", () => {
    const { cave, p1 } = corridor(8);
    p1.points = 8;
    buyItem(cave, "p1", "espada");

    // be22: o dash anda até a parede e a racha ao terminar.
    expect(attack(cave, "p1", 1000)).toBe("swung");
    stepDashes(cave, 2000);
    expect(getCell(cave.map, 8, 3)).toBe("#");
    expect(cave.wallDamage.get(3 * cave.map.width + 8)).toBe(1);
  });

  it("@spec:AC-143 Arco dispara flecha de alcance 7 e a carga cai de 1 para 0", () => {
    const { cave, p1 } = corridor(14);
    p1.points = 10;
    buyItem(cave, "p1", "arco");
    expect(p1.slots[1]?.ammo).toBe(1);

    expect(attack(cave, "p1", 1000)).toBe("shot");
    expect(p1.slots[1]?.ammo).toBe(0);
    expect(cave.projectiles).toHaveLength(1);
    stepProjectiles(cave, 5000);

    // Parede a 8 células (x = 14) fica fora do alcance; a flecha some sem quebrá-la.
    expect(cave.projectiles).toHaveLength(0);
    expect(getCell(cave.map, 14, 3)).toBe("#");
    expect(cave.wallDamage.size).toBe(0);
  });

  it("@spec:AC-144 Pistola dispara bala mais rápida que a flecha, quebra a parede inteira num tiro e a carga cai de 6 para 5", () => {
    const { cave, p1 } = corridor(9);
    p1.points = 14;
    buyItem(cave, "p1", "pistola");
    expect(p1.slots[1]?.ammo).toBe(6);

    expect(shopItem("pistola").weapon.projectile_speed).toBeGreaterThan(shopItem("arco").weapon.projectile_speed);
    expect(attack(cave, "p1", 1000)).toBe("shot");
    expect(p1.slots[1]?.ammo).toBe(5);
    stepProjectiles(cave, 1300);

    expect(getCell(cave.map, 9, 3)).toBe(".");
    expect(p1.points).toBe(1);
  });
});
