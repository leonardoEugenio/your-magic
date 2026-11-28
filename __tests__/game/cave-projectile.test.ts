import { attack, selectSlot, spawnPlayer } from "@/app/game/cave";
import { reload, stepProjectiles } from "@/app/game/projectile";
import { buildView } from "@/app/game/vision";
import { normalizeWeapon } from "@/app/game/weapon";
import { punchValues } from "@/app/lib/weapon-schema";
import type { Weapon } from "@/app/types/weapon";
import { getCell, setCell, setCrackedWall, setup } from "@/test-utils/cave-fixture";

export function rangedWeapon(overrides: Record<string, unknown> = {}): Weapon {
  const weapon = normalizeWeapon({
    ...punchValues(),
    name: "Arco",
    weapon_type: "projetil",
    damage: 2, // quebra a parede num tiro só (vida 2, be11)
    max_range: 5,
    projectile_speed: 10,
    ammo_capacity: 6,
    ammo_cost: 3,
  });
  return { ...weapon, price: 1, ...overrides } as Weapon;
}

// Jogador em (6,3) virado para a direita, num corredor aberto até `wallAt`
// (parede nela), com a arma de distância no espaço 2, carregada.
function corridor(wallAt: number, weapon = rangedWeapon(), ammo = 6) {
  const ctx = setup();
  ctx.p1.position = { x: 6, y: 3 };
  ctx.p1.facing = "right";
  for (let x = 7; x < wallAt; x++) setCell(ctx.cave.map, x, 3, ".");
  setCell(ctx.cave.map, wallAt, 3, "#");
  ctx.p1.slots[1] = { weapon, progress: weapon.price, ammo };
  selectSlot(ctx.cave, "p1", 1);
  return ctx;
}

describe("projéteis", () => {
  it("@spec:AC-127 projétil viaja na diagonal apontada e colide com a primeira parede do percurso", () => {
    const { cave, p1 } = corridor(12);
    p1.aimAngle = 45;
    setCell(cave.map, 7, 4, ".");
    setCell(cave.map, 8, 5, ".");
    setCell(cave.map, 9, 6, "#");

    expect(attack(cave, "p1", 1000, 45)).toBe("shot");
    expect(cave.projectiles[0].position).toMatchObject({ x: expect.closeTo(6 + Math.SQRT1_2), y: expect.closeTo(3 + Math.SQRT1_2) });
    stepProjectiles(cave, 1300);

    expect(getCell(cave.map, 9, 6)).toBe(".");
    expect(cave.projectiles).toHaveLength(0);
    expect(p1.points).toBe(1);
  });

  it("@spec:AC-073 Espaço solta um projétil na célula à frente, que anda uma célula por passo", () => {
    const { cave, p1 } = corridor(11);
    expect(attack(cave, "p1", 1000)).toBe("shot");
    expect(p1.punches).toBe(1);
    expect(cave.projectiles).toHaveLength(1);
    expect(cave.projectiles[0].position).toEqual({ x: 7, y: 3 });

    // 10 células por segundo = um passo a cada 100 ms.
    stepProjectiles(cave, 1099);
    expect(cave.projectiles[0].position).toMatchObject({ x: 7.75, y: 3 });
    stepProjectiles(cave, 1100);
    expect(cave.projectiles[0].position).toEqual({ x: 8, y: 3 });
  });

  it("@spec:AC-073 velocidade 0 usa o mínimo de 4 células por segundo", () => {
    const { cave } = corridor(11, rangedWeapon({ projectile_speed: 0 }));
    attack(cave, "p1", 1000);
    stepProjectiles(cave, 1249);
    expect(cave.projectiles[0].position).toMatchObject({ x: 7.75, y: 3 });
    stepProjectiles(cave, 1250);
    expect(cave.projectiles[0].position).toEqual({ x: 8, y: 3 });
  });

  it("@spec:AC-074 o projétil quebra a primeira parede, dá 1 ponto a quem atirou e some", () => {
    const { cave, p1 } = corridor(10);
    attack(cave, "p1", 1000);
    stepProjectiles(cave, 1300);
    expect(getCell(cave.map, 10, 3)).toBe(".");
    expect(p1.points).toBe(1);
    expect(cave.projectiles).toHaveLength(0);
  });

  it("@spec:AC-075 no fim do alcance o projétil some sem quebrar nada", () => {
    const { cave, p1 } = corridor(10, rangedWeapon({ max_range: 3 }));
    attack(cave, "p1", 1000);
    stepProjectiles(cave, 5000);
    expect(cave.projectiles).toHaveLength(0);
    expect(getCell(cave.map, 10, 3)).toBe("#");
    expect(p1.points).toBe(0);
  });

  it("@spec:AC-075 rocha, bandeira e borda param o projétil sem quebrar", () => {
    const { cave, p1 } = corridor(10);
    p1.facing = "up";
    setCell(cave.map, 6, 2, ".");
    setCell(cave.map, 6, 1, ".");
    attack(cave, "p1", 1000);
    stepProjectiles(cave, 5000);
    expect(cave.projectiles).toHaveLength(0);
    expect(getCell(cave.map, 6, 0)).toBe("X");
    expect(getCell(cave.map, 5, 1)).toBe("#");
    expect(p1.points).toBe(0);
  });

  it("@spec:AC-076 quem enxerga vê o projétil voando, com o tipo da arma", () => {
    const { cave } = corridor(12);
    spawnPlayer(cave, "p2", "nimue", "vermelho").position = { x: 5, y: 3 };
    attack(cave, "p1", 1000);
    stepProjectiles(cave, 1100);

    const seen = buildView(cave, "p2").projectiles;
    expect(seen).toHaveLength(1);
    expect(seen[0]).toMatchObject({ direction: "right", weaponType: "projetil" });
    expect(buildView(cave, "p1").projectiles).toEqual(seen.map((p) => ({ ...p, x: p.x - 1 })));
  });

  it("@spec:AC-077 soco e corpo a corpo não soltam projétil nem gastam munição", () => {
    const { cave, p1 } = corridor(7);
    selectSlot(cave, "p1", 0);
    setCrackedWall(cave, 7, 3);
    expect(attack(cave, "p1", 1000)).toBe("broke");
    expect(cave.projectiles).toHaveLength(0);
    expect(p1.slots[1]?.ammo).toBe(6);
  });
});

describe("munição", () => {
  it("@spec:AC-078 a arma nasce carregada e cada tiro gasta 1", () => {
    const { cave } = corridor(12);
    expect(buildView(cave, "p1").slotDetails[1]).toMatchObject({ ammo: 6, ammoCapacity: 6, ammoCost: 3 });
    attack(cave, "p1", 1000);
    expect(buildView(cave, "p1").slotDetails[1]).toMatchObject({ ammo: 5, ammoCapacity: 6 });
    expect(buildView(cave, "p1").slotDetails[0]).toMatchObject({ ammo: null, ammoCapacity: null });
  });

  it("@spec:AC-079 sem munição a arma não dispara", () => {
    const { cave, p1 } = corridor(12, rangedWeapon(), 0);
    expect(attack(cave, "p1", 1000)).toBe("no-ammo");
    expect(cave.projectiles).toHaveLength(0);
    expect(p1.punches).toBe(0);
  });

  it("@spec:AC-080 R gasta o custo da recarga e enche a carga", () => {
    const { cave, p1 } = corridor(12, rangedWeapon(), 1);
    p1.points = 5;
    expect(reload(cave, "p1")).toBe("reloaded");
    expect(p1.slots[1]?.ammo).toBe(6);
    expect(p1.points).toBe(2);
  });

  it("@spec:AC-081 R sem matéria suficiente não recarrega, e com a carga cheia não cobra", () => {
    const { cave, p1 } = corridor(12, rangedWeapon(), 0);
    p1.points = 2;
    expect(reload(cave, "p1")).toBe("no-matter");
    expect(p1.slots[1]?.ammo).toBe(0);
    expect(p1.points).toBe(2);

    p1.slots[1]!.ammo = 6;
    p1.points = 10;
    expect(reload(cave, "p1")).toBe("full");
    expect(p1.points).toBe(10);
    selectSlot(cave, "p1", 0);
    expect(reload(cave, "p1")).toBe("not-ranged");
  });
});
