import { attack, selectSlot } from "@/app/game/cave";
import { stepProjectiles } from "@/app/game/projectile";
import { normalizeWeapon, priceFloor } from "@/app/game/weapon";
import { WEAPON_FIELDS } from "@/app/lib/weapon-fields";
import { punchValues } from "@/app/lib/weapon-schema";
import { STARTING_PUNCH } from "@/app/types/cave";
import type { Weapon } from "@/app/types/weapon";
import { PUNCH_BLOCK_COOLDOWN_MS } from "@/app/game/melee";
import { getCell, place, setCell, setup, step } from "@/test-utils/cave-fixture";

function weapon(overrides: Record<string, unknown>): Weapon {
  return { ...normalizeWeapon({ ...punchValues(), name: "Teste", ...overrides }), price: 1 } as Weapon;
}

// Jogador em (6,3) virado para a direita, com `selected` na mão e parede em (7,3).
function facingWall(selected?: Weapon) {
  const ctx = setup();
  ctx.p1.position = { x: 6, y: 3 };
  ctx.p1.facing = "right";
  setCell(ctx.cave.map, 7, 3, "#");
  if (selected) {
    ctx.p1.slots[1] = { weapon: selected, progress: 1, ammo: selected.ammo_capacity };
    selectSlot(ctx.cave, "p1", 1);
  }
  return ctx;
}

const square3x3 = (cx: number, cy: number): [number, number][] =>
  [-1, 0, 1].flatMap((dy) => [-1, 0, 1].map((dx): [number, number] => [cx + dx, cy + dy]));

describe("vida da parede", () => {
  it("@spec:AC-114 o soco volta a ter intervalo de 100 ms, base do preço das armas", () => {
    expect(STARTING_PUNCH.cooldown).toBe(100);
    expect(WEAPON_FIELDS.cooldown.punch).toBe(100);
    // Uma arma com o intervalo do soco não paga nada a mais por ele.
    expect(priceFloor(normalizeWeapon({ ...punchValues(), cooldown: 100 }))).toBe(priceFloor(normalizeWeapon(punchValues())));

    const { cave } = setup();
    expect(attack(cave, "p1", 1000)).not.toBe("too-soon");
    expect(attack(cave, "p1", 1100)).not.toBe("too-soon");
  });

  it("@spec:AC-115 uma parede aguenta dois socos e só o segundo dá o ponto", () => {
    const { cave, p1 } = facingWall();
    expect(attack(cave, "p1", 1000)).toBe("cracked");
    expect(getCell(cave.map, 7, 3)).toBe("#");
    expect(p1.points).toBe(0);
    // be21: o soco em bloco espera 300 ms entre golpes.
    expect(attack(cave, "p1", 1300)).toBe("broke");
    expect(getCell(cave.map, 7, 3)).toBe(".");
    expect(p1.points).toBe(1);
  });

  it("@spec:AC-116 dano 2 quebra a área de uma vez; dano 1 só racha a área", () => {
    const strong = facingWall(weapon({ damage: 2, impact_radius: 1 }));
    const walls = square3x3(7, 3).filter(([x, y]) => getCell(strong.cave.map, x, y) === "#");
    expect(attack(strong.cave, "p1", 1000)).toBe("broke");
    expect(walls.every(([x, y]) => getCell(strong.cave.map, x, y) === ".")).toBe(true);
    expect(strong.p1.points).toBe(walls.length);

    const weak = facingWall(weapon({ damage: 1, impact_radius: 1 }));
    expect(attack(weak.cave, "p1", 1000)).toBe("cracked");
    expect(walls.every(([x, y]) => getCell(weak.cave.map, x, y) === "#")).toBe(true);
    expect(weak.p1.points).toBe(0);
    expect(attack(weak.cave, "p1", 2000)).toBe("broke");
    expect(weak.p1.points).toBe(walls.length);
  });

  it("@spec:AC-116 o projétil tira o dano da arma; dano 0 ainda tira 1 de vida", () => {
    const bow = (damage: number) => weapon({ weapon_type: "projetil", damage, max_range: 1, ammo_capacity: 5, ammo_cost: 1 });

    const strong = facingWall(bow(2));
    attack(strong.cave, "p1", 1000);
    stepProjectiles(strong.cave, 100_000);
    expect(getCell(strong.cave.map, 7, 3)).toBe(".");

    const zero = facingWall(bow(0));
    attack(zero.cave, "p1", 1000);
    stepProjectiles(zero.cave, 100_000);
    expect(getCell(zero.cave.map, 7, 3)).toBe("#"); // rachou
    attack(zero.cave, "p1", 200_000);
    stepProjectiles(zero.cave, 300_000);
    expect(getCell(zero.cave.map, 7, 3)).toBe("."); // segundo tiro quebra
  });

  it("@spec:AC-117 segurar Espaço e andar com o soco quebra no máximo 3 blocos em 2 s", () => {
    const { cave, p1 } = setup();
    place(p1, 1, 7);
    for (let x = 2; x < cave.map.width - 1; x++) setCell(cave.map, x, 7, "#");
    for (let now = 1000; now < 3000; now += 50) {
      step(cave, "p1", "right", now);
      attack(cave, "p1", now, 0);
    }
    // be21: 300 ms entre golpes em bloco e 2 golpes por parede → um bloco a cada 600 ms.
    expect(p1.points).toBe(Math.floor(2000 / (2 * PUNCH_BLOCK_COOLDOWN_MS)));
  });
});
