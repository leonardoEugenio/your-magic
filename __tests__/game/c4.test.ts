import { attack, removePlayer, selectSlot, spawnPlayer } from "@/app/game/cave";
import { detonate } from "@/app/game/charge";
import { buildView } from "@/app/game/vision";
import { normalizeWeapon } from "@/app/game/weapon";
import { punchValues } from "@/app/lib/weapon-schema";
import type { Weapon } from "@/app/types/weapon";
import { getCell, setCell, setup } from "@/test-utils/cave-fixture";

function c4(): Weapon {
  const weapon = normalizeWeapon({
    ...punchValues(),
    name: "C4",
    weapon_type: "projetil",
    damage: 2,
    explosion_enabled: true,
    explosion_radius: 2,
    explosion_shape: "quadrado",
    ammo_capacity: 3,
  });
  return { ...weapon, price: 1, plantable: true } as Weapon;
}

// Jogador em (6,3) com o C4 (3 cargas) no espaço 2, selecionado.
function withC4() {
  const ctx = setup();
  ctx.p1.position = { x: 6, y: 3 };
  const weapon = c4();
  ctx.p1.slots[1] = { weapon, progress: weapon.price, ammo: 3 };
  selectSlot(ctx.cave, "p1", 1);
  return ctx;
}

describe("C4", () => {
  it("@spec:AC-145 Espaço planta o C4 na célula do jogador, gasta 1 carga e a view o mostra", () => {
    const { cave, p1 } = withC4();
    expect(attack(cave, "p1", 1000)).toBe("planted");
    expect(cave.charges).toHaveLength(1);
    expect(cave.charges[0]).toMatchObject({ ownerId: "p1", position: { x: 6, y: 3 } });
    expect(p1.slots[1]?.ammo).toBe(2);
    expect(cave.projectiles).toHaveLength(0);

    expect(attack(cave, "p1", 2000)).toBe("planted");
    expect(p1.slots[1]?.ammo).toBe(1);
    expect(cave.charges).toHaveLength(2);

    // A janela é 21×15 centrada no jogador: a célula dele fica em (10,7).
    const view = buildView(cave, "p1");
    expect(view.charges).toContainEqual({ x: 10, y: 7 });
  });

  it("@spec:AC-145 sem carga não planta", () => {
    const { cave, p1 } = withC4();
    p1.slots[1]!.ammo = 0;
    expect(attack(cave, "p1", 1000)).toBe("no-ammo");
    expect(cave.charges).toHaveLength(0);
  });

  it("@spec:AC-146 detonar quebra as paredes a até 2 células, dá matéria, remove os C4 e não gasta carga", () => {
    const { cave, p1 } = withC4();
    attack(cave, "p1", 1000);
    p1.position = { x: 4, y: 4 };
    const ammoBefore = p1.slots[1]?.ammo;

    // Quadrado 5×5 em volta de (6,3): x 4..8, y 1..5. Fora da base, x 7 e 8 são parede.
    const inside = [7, 8].flatMap((x) => [1, 2, 3, 4, 5].map((y) => [x, y]));
    const broken = detonate(cave, "p1");

    expect(broken).toBeGreaterThan(0);
    expect(p1.points).toBe(broken);
    for (const [x, y] of inside) expect(getCell(cave.map, x, y)).toBe(".");
    expect(getCell(cave.map, 9, 3)).toBe("#");
    expect(cave.charges).toHaveLength(0);
    expect(p1.slots[1]?.ammo).toBe(ammoBefore);
  });

  it("@spec:AC-146 detona só os C4 do dono", () => {
    const { cave } = withC4();
    spawnPlayer(cave, "p2", "outro", "azul");
    attack(cave, "p1", 1000);
    setCell(cave.map, 10, 1, ".");
    cave.charges.push({ id: 99, ownerId: "p2", position: { x: 10, y: 1 }, weapon: c4() });
    detonate(cave, "p1");
    expect(cave.charges).toHaveLength(1);
    expect(cave.charges[0].ownerId).toBe("p2");
  });

  it("@spec:AC-147 C4 de quem sai da caverna some sem explodir", () => {
    const { cave } = withC4();
    attack(cave, "p1", 1000);
    const walls = cave.map.cells.filter((c) => c === "#").length;
    removePlayer(cave, "p1");
    expect(cave.charges).toHaveLength(0);
    expect(cave.map.cells.filter((c) => c === "#").length).toBe(walls);
  });
});
