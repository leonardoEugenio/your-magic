import { attack, selectSlot } from "@/app/game/cave";
import { stepProjectiles } from "@/app/game/projectile";
import { normalizeWeapon } from "@/app/game/weapon";
import { punchValues } from "@/app/lib/weapon-schema";
import type { Weapon } from "@/app/types/weapon";
import { getCell, place, setCell, setup, step } from "@/test-utils/cave-fixture";

// Dano 2: cada parede atingida quebra num golpe só (vida 2, be11).
function weapon(overrides: Record<string, unknown>): Weapon {
  return { ...normalizeWeapon({ ...punchValues(), name: "Teste", damage: 2, ...overrides }), price: 1 } as Weapon;
}

// Jogador em (6,3) virado para a direita, parede logo à frente (7,3) ou, com
// `wallAt`, um corredor aberto até a parede nessa coluna.
function arena(selected: Weapon, wallAt = 7) {
  const ctx = setup();
  ctx.p1.position = { x: 6, y: 3 };
  ctx.p1.facing = "right";
  for (let x = 7; x < wallAt; x++) setCell(ctx.cave.map, x, 3, ".");
  setCell(ctx.cave.map, wallAt, 3, "#");
  ctx.p1.slots[1] = { weapon: selected, progress: 1, ammo: selected.ammo_capacity };
  selectSlot(ctx.cave, "p1", 1);
  return ctx;
}

function wallsIn(map: Parameters<typeof getCell>[0], cells: [number, number][]) {
  return cells.filter(([x, y]) => getCell(map, x, y) === "#").length;
}

function square(cx: number, cy: number, r: number): [number, number][] {
  const cells: [number, number][] = [];
  for (let y = cy - r; y <= cy + r; y++) for (let x = cx - r; x <= cx + r; x++) cells.push([x, y]);
  return cells;
}

describe("quebra em área", () => {
  it("@spec:AC-085 picareta de raio 2 quebra o quadrado 5×5 em volta da parede atingida, 1 ponto por parede", () => {
    const { cave, p1 } = arena(weapon({ weapon_type: "corpo_a_corpo", impact_radius: 2 }));
    setCell(cave.map, 8, 4, "X");
    const area = square(7, 3, 2);
    const walls = wallsIn(cave.map, area);
    expect(walls).toBeGreaterThan(10);

    expect(attack(cave, "p1", 1000)).toBe("broke");

    expect(wallsIn(cave.map, area)).toBe(0);
    expect(getCell(cave.map, 8, 4)).toBe("X");
    expect(getCell(cave.map, 4, 4)).toBe("r");
    expect(getCell(cave.map, 10, 3)).toBe("#");
    expect(p1.points).toBe(walls);
  });

  it("@spec:AC-085 andar contra a parede com a picareta também quebra a área", () => {
    const { cave, p1 } = arena(weapon({ weapon_type: "corpo_a_corpo", impact_radius: 1 }));
    place(p1, 6, 3);
    expect(step(cave, "p1", "right", 1000)).toBe("punched");
    expect(wallsIn(cave.map, square(7, 3, 1))).toBe(0);
    expect(p1.points).toBeGreaterThan(1);
  });

  it("@spec:AC-086 bazuca: o projétil explode em círculo onde bate", () => {
    const bazooka = weapon({ weapon_type: "explosiva", max_range: 8, projectile_speed: 30, explosion_enabled: true, explosion_radius: 2, explosion_shape: "circulo", ammo_capacity: 2, ammo_cost: 1 });
    const { cave, p1 } = arena(bazooka, 10);
    attack(cave, "p1", 1000);
    stepProjectiles(cave, 5000);

    // Círculo de raio 2 em volta de (10,3); x ≥ 12 já é a base azul.
    expect(getCell(cave.map, 10, 3)).toBe(".");
    expect(getCell(cave.map, 10, 5)).toBe(".");
    expect(getCell(cave.map, 11, 4)).toBe(".");
    expect(getCell(cave.map, 11, 5)).toBe("#");
    expect(getCell(cave.map, 9, 5)).toBe("#");
    expect(p1.points).toBeGreaterThan(5);
  });

  it("@spec:AC-086 quadrado quebra 5×5 e cone só à frente", () => {
    const squareBlast = arena(weapon({ max_range: 1, explosion_enabled: true, explosion_radius: 2, explosion_shape: "quadrado" }));
    attack(squareBlast.cave, "p1", 1000);
    expect(getCell(squareBlast.cave.map, 9, 5)).toBe(".");

    const cone = arena(weapon({ max_range: 1, explosion_enabled: true, explosion_radius: 2, explosion_shape: "cone" }));
    attack(cone.cave, "p1", 1000);
    expect(getCell(cone.cave.map, 9, 3)).toBe(".");
    expect(getCell(cone.cave.map, 9, 5)).toBe(".");
    expect(getCell(cone.cave.map, 7, 5)).toBe("#");
  });

  it("@spec:AC-086 a explosão também acontece no fim do alcance; sem explosão ligada o raio não quebra", () => {
    const open = arena(weapon({ max_range: 2, explosion_enabled: true, explosion_radius: 1, explosion_shape: "quadrado" }), 12);
    expect(attack(open.cave, "p1", 1000)).toBe("broke");
    expect(getCell(open.cave.map, 8, 2)).toBe(".");

    const off = arena(weapon({ max_range: 1, explosion_enabled: false, explosion_radius: 5 }));
    attack(off.cave, "p1", 1000);
    expect(getCell(off.cave.map, 7, 3)).toBe(".");
    expect(getCell(off.cave.map, 8, 3)).toBe("#");
    expect(off.p1.points).toBe(1);
  });
});
