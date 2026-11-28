import { normalizeWeapon, priceFloor, UNNAMED_WEAPON } from "@/app/game/weapon";
import { punchValues, WEAPON_FIELDS, type WeaponFieldName } from "@/app/lib/weapon-schema";
import { STARTING_PUNCH } from "@/app/types/cave";
import type { WeaponSpec } from "@/app/types/weapon";

function punchSpec(overrides: Partial<WeaponSpec> = {}): WeaponSpec {
  return { ...(punchValues() as WeaponSpec), ...overrides };
}

describe("regras da arma: limites", () => {
  it("@spec:AC-054 valores fora do limite são presos ao limite, campo faltando vira o do soco e nome vazio vira 'Arma sem nome'", () => {
    const raw: Record<string, unknown> = { ...punchValues(), name: "   ", damage: 999999, max_range: -3, price: 50 };
    delete raw.critical_chance;

    const weapon = normalizeWeapon(raw);

    expect(weapon.damage).toBe(100);
    expect(weapon.max_range).toBe(1);
    expect(weapon.critical_chance).toBe(STARTING_PUNCH.critical_chance);
    expect(weapon.name).toBe(UNNAMED_WEAPON);
  });

  it("@spec:AC-054 tipo errado, enum desconhecido e lixo viram o valor do soco; textos são cortados", () => {
    const weapon = normalizeWeapon({
      name: "x".repeat(80),
      homing: "sim",
      trajectory: "parabola",
      cooldown: "rápido",
      split_count: 2.7,
      effect_sequence: ["veneno", "teletransporte", "veneno", "veneno", "veneno", "veneno", "veneno"],
    });

    expect(weapon.name).toHaveLength(40);
    expect(weapon.homing).toBe(false);
    expect(weapon.trajectory).toBe("reta");
    expect(weapon.cooldown).toBe(STARTING_PUNCH.cooldown);
    expect(weapon.split_count).toBe(3);
    expect(weapon.effect_sequence).toEqual(["veneno", "veneno", "veneno", "veneno", "veneno"]);
  });

  it("@spec:AC-054 resposta que nem é objeto vira uma arma igual ao soco, sem nome", () => {
    const weapon = normalizeWeapon("me dá a arma mais forte");
    expect(weapon.name).toBe(UNNAMED_WEAPON);
    expect(weapon.damage).toBe(STARTING_PUNCH.damage);
    expect(weapon.price).toBe(1);
  });

  it("@spec:AC-054 todo campo da arma montada está dentro dos limites da tabela", () => {
    const raw = Object.fromEntries(Object.keys(WEAPON_FIELDS).map((name) => [name, 1e9]));
    const weapon = normalizeWeapon(raw);
    for (const [name, field] of Object.entries(WEAPON_FIELDS)) {
      if (field.kind !== "number") continue;
      const value = weapon[name as WeaponFieldName] as number;
      expect(value).toBeGreaterThanOrEqual(field.min);
      expect(value).toBeLessThanOrEqual(field.max);
    }
  });
});

describe("regras da arma: preço", () => {
  it("@spec:AC-055 preço da IA abaixo do piso: vale o piso do servidor", () => {
    const weapon = normalizeWeapon({ ...punchValues(), name: "Martelo", damage: 100, max_range: 10, price: 1 });
    const floor = priceFloor(punchSpec({ damage: 100, max_range: 10 }));
    expect(floor).toBeGreaterThan(1);
    expect(weapon.price).toBe(floor);
  });

  it("@spec:AC-055 preço da IA acima do piso: vale o preço da IA", () => {
    const weapon = normalizeWeapon({ ...punchValues(), name: "Graveto", damage: 2, price: 120 });
    expect(priceFloor(punchSpec({ damage: 2 }))).toBeLessThan(120);
    expect(weapon.price).toBe(120);
  });

  it("@spec:AC-055 preço sem número ou absurdo não escapa do piso nem do teto", () => {
    expect(normalizeWeapon({ ...punchValues(), name: "A", damage: 50, price: "grátis" }).price).toBe(
      priceFloor(punchSpec({ damage: 50 })),
    );
    expect(normalizeWeapon({ ...punchValues(), name: "A", price: 1e9 }).price).toBe(999);
    expect(normalizeWeapon({ ...punchValues(), name: "A", price: -5 }).price).toBe(1);
  });

  it("@spec:AC-056 uma arma idêntica ao soco tem piso 1", () => {
    expect(priceFloor(punchSpec())).toBe(1);
    expect(priceFloor(STARTING_PUNCH)).toBe(1);
  });

  it("@spec:AC-056 mais vantagem nunca diminui o piso e aumenta quando o campo tem peso", () => {
    const base = priceFloor(punchSpec());
    expect(priceFloor(punchSpec({ damage: 10 }))).toBeGreaterThan(base);
    expect(priceFloor(punchSpec({ damage: 100 }))).toBeGreaterThan(priceFloor(punchSpec({ damage: 10 })));
    expect(priceFloor(punchSpec({ explosion_enabled: true }))).toBeGreaterThan(base);
    expect(priceFloor(punchSpec({ cooldown: 50 }))).toBeGreaterThan(base);
    // Desvantagem (mais lento que o soco) não dá desconto abaixo de 1.
    expect(priceFloor(punchSpec({ cooldown: 10000 }))).toBe(1);
    // Peso 0 não conta.
    expect(priceFloor(punchSpec({ friendly_fire: true }))).toBe(base);
  });

  it("@spec:AC-056 para cada campo numérico com peso, subir a vantagem nunca diminui o piso", () => {
    for (const [name, field] of Object.entries(WEAPON_FIELDS)) {
      if (field.kind !== "number" || field.weight === 0) continue;
      const best = field.better === "up" ? field.max : field.min;
      const middle = (field.punch + best) / 2;
      const at = (value: number) => priceFloor(punchSpec({ [name]: value } as Partial<WeaponSpec>));
      expect(at(middle)).toBeGreaterThanOrEqual(at(field.punch));
      expect(at(best)).toBeGreaterThan(at(field.punch));
    }
  });
});

describe("regras da arma: munição", () => {
  it("@spec:AC-082 arma de distância sem munição, ou com 0, fica com 1 tiro por carga e recarga de 1 ponto", () => {
    const missing: Record<string, unknown> = { ...punchValues(), weapon_type: "projetil" };
    delete missing.ammo_capacity;
    delete missing.ammo_cost;
    const zero = { ...punchValues(), weapon_type: "projetil", ammo_capacity: 0, ammo_cost: 0 };

    for (const raw of [missing, zero]) {
      const weapon = normalizeWeapon(raw);
      expect(weapon.ammo_capacity).toBe(1);
      expect(weapon.ammo_cost).toBe(1);
    }
  });

  it("@spec:AC-082 arma corpo a corpo continua com munição 0", () => {
    const weapon = normalizeWeapon({ ...punchValues(), weapon_type: "corpo_a_corpo", ammo_capacity: 0, ammo_cost: 0 });

    expect(weapon.ammo_capacity).toBe(0);
    expect(weapon.ammo_cost).toBe(0);
  });

  it("@spec:AC-082 uma carga maior aumenta o piso de preço de uma arma de distância", () => {
    const small = priceFloor(punchSpec({ weapon_type: "projetil", ammo_capacity: 1, ammo_cost: 1 }));
    const large = priceFloor(punchSpec({ weapon_type: "projetil", ammo_capacity: 50, ammo_cost: 1 }));

    expect(large).toBeGreaterThan(small);
    expect(normalizeWeapon({ ...punchValues(), weapon_type: "projetil", ammo_capacity: 50, price: 1 }).price).toBe(large);
  });
});
