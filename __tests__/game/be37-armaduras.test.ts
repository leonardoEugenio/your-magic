import { armoredDamage, maxHealthOf, resistedPushCells } from "@/app/game/armor";
import { move, spawnPlayer } from "@/app/game/cave";
import { STEP_DISTANCE } from "@/app/game/body";
import { damagePlayer, respawnPlayer } from "@/app/game/health";
import { moveItem, quickMove } from "@/app/game/inventory";
import { startKnockback } from "@/app/game/knockback";
import { buyItem, SHOP_ITEMS, shopItem } from "@/app/game/shop";
import { MAX_HEALTH, type Cave, type CavePlayer } from "@/app/types/cave";
import type { ArmorStats, Weapon, WeaponSlot } from "@/app/types/weapon";
import { place, setup } from "@/test-utils/cave-fixture";

// Armaduras de pedra (be37): loja, espaço de armadura e os sete parâmetros.

const PISTOL = { how: "weapon", weapon: "Pistola" } as const;
const SWORD = { how: "weapon", weapon: "Espada" } as const;

function wear(player: CavePlayer, id: "armadura-leve" | "armadura-media" | "armadura-pesada"): void {
  const { weapon } = shopItem(id);
  player.armor = { weapon, progress: weapon.price, ammo: 0 };
}

// Armadura de teste com os parâmetros que as de pedra deixam em 0.
function testArmor(stats: Partial<ArmorStats>): WeaponSlot {
  const base = shopItem("armadura-leve").weapon;
  const armor: ArmorStats = { ...base.armor!, absorption: 0, ...stats };
  const weapon: Weapon = { ...base, name: "Armadura de teste", armor };
  return { weapon, progress: weapon.price, ammo: 0, durability: armor.durability };
}

// Inimigo azul ao lado de p1, para levar dano.
function enemyOf(cave: Cave): CavePlayer {
  const enemy = spawnPlayer(cave, "p2", "morgana", "azul");
  place(enemy, 12, 4);
  return enemy;
}

describe("loja de armaduras", () => {
  it("@spec:AC-353 a loja vende as três armaduras de pedra com os números da tabela", () => {
    const armors = SHOP_ITEMS.filter((item) => item.category === "armadura");
    expect(armors.map((item) => [item.id, item.weapon.name, item.weapon.price])).toEqual([
      ["armadura-leve", "Armadura de Pedra Leve", 10],
      ["armadura-media", "Armadura de Pedra Média", 20],
      ["armadura-pesada", "Armadura de Pedra Pesada", 30],
    ]);
    const stats = armors.map((item) => item.weapon.armor);
    expect(stats.map((armor) => [armor?.absorption, armor?.speed])).toEqual([
      [5, 0],
      [10, -2],
      [20, -5],
    ]);
    for (const armor of stats) {
      expect(armor).toMatchObject({ extraHealth: 0, knockbackResistance: 0, projectileResistance: 0, explosionResistance: 0 });
      expect(armor?.durability).toBeUndefined();
    }
    expect(armors[2].weapon.description).toContain("20%");
    expect(armors[2].weapon.description).toContain("5%");
  });

  it("@spec:AC-354 comprar armadura sem nenhuma vestida põe ela no espaço de armadura, cobra e não mexe na mão", () => {
    const { cave, p1 } = setup();
    p1.points = 25;

    expect(buyItem(cave, "p1", "armadura-media")).toBe("bought");

    expect(p1.armor?.weapon.name).toBe("Armadura de Pedra Média");
    expect(p1.points).toBe(5);
    expect(p1.slots.slice(1).every((slot) => slot === null)).toBe(true);
    expect(p1.backpack.every((slot) => slot === null)).toBe(true);
    expect(p1.selectedSlot).toBe(0);
    expect(cave.sounds.some((sound) => sound.key === "moeda-compra" && sound.listenerId === "p1")).toBe(true);
  });

  it("@spec:AC-355 comprar armadura vestindo outra: a nova veste e a antiga vai para a mochila", () => {
    const { cave, p1 } = setup();
    p1.points = 40;
    buyItem(cave, "p1", "armadura-leve");

    expect(buyItem(cave, "p1", "armadura-pesada")).toBe("bought");

    expect(p1.armor?.weapon.name).toBe("Armadura de Pedra Pesada");
    expect(p1.backpack[0]?.weapon.name).toBe("Armadura de Pedra Leve");
    expect(p1.points).toBe(0);
  });

  it("@spec:AC-355 com a mochila cheia a compra é recusada como sem espaço e nada é cobrado", () => {
    const { cave, p1 } = setup();
    p1.points = 50;
    buyItem(cave, "p1", "armadura-leve");
    const filler = shopItem("picareta").weapon;
    p1.backpack = p1.backpack.map(() => ({ weapon: filler, progress: filler.price, ammo: 0 }));

    expect(buyItem(cave, "p1", "armadura-media")).toBe("no-slot");

    expect(p1.points).toBe(40);
    expect(p1.armor?.weapon.name).toBe("Armadura de Pedra Leve");
  });
});

describe("a armadura protege", () => {
  it("@spec:AC-356 a Pesada absorve 20%: um tiro de pistola de 25 tira 20; sem armadura tira 25", () => {
    const { cave, p1 } = setup();
    const enemy = enemyOf(cave);
    wear(enemy, "armadura-pesada");

    damagePlayer(cave, p1, enemy, 25, PISTOL, "projetil");
    expect(enemy.health).toBe(MAX_HEALTH - 20);

    damagePlayer(cave, p1, enemy, 10, SWORD);
    expect(enemy.health).toBe(MAX_HEALTH - 28);
    damagePlayer(cave, undefined, enemy, 50, { how: "c4" });
    expect(enemy.health).toBe(MAX_HEALTH - 68);

    const bare = setup();
    const naked = enemyOf(bare.cave);
    damagePlayer(bare.cave, bare.p1, naked, 25, PISTOL, "projetil");
    expect(naked.health).toBe(MAX_HEALTH - 25);
  });

  it("@spec:AC-356 armadura só na mochila não protege", () => {
    const { cave, p1 } = setup();
    const enemy = enemyOf(cave);
    wear(enemy, "armadura-pesada");
    expect(quickMove(enemy, { area: "armadura", index: 0 })).toBe(true);
    expect(enemy.armor).toBeNull();

    damagePlayer(cave, p1, enemy, 25, PISTOL, "projetil");
    expect(enemy.health).toBe(MAX_HEALTH - 25);

    // Botão direito na armadura da mochila: veste de novo.
    expect(quickMove(enemy, { area: "mochila", index: 0 })).toBe(true);
    expect(enemy.armor?.weapon.name).toBe("Armadura de Pedra Pesada");
  });

  it("@spec:AC-357 a Média anda 98% e a Pesada 95% do passo normal; a Leve anda igual a quem não veste", () => {
    const walked = (armor?: "armadura-leve" | "armadura-media" | "armadura-pesada") => {
      const { cave, p1 } = setup();
      place(p1, 3, 3);
      if (armor) wear(p1, armor);
      const start = p1.exact.x;
      move(cave, "p1", 1, 0, 1000);
      return p1.exact.x - start;
    };
    expect(walked()).toBeCloseTo(STEP_DISTANCE);
    expect(walked("armadura-leve")).toBeCloseTo(STEP_DISTANCE);
    expect(walked("armadura-media")).toBeCloseTo(STEP_DISTANCE * 0.98);
    expect(walked("armadura-pesada")).toBeCloseTo(STEP_DISTANCE * 0.95);
  });

  it("@spec:AC-358 resistência a projéteis vale só no tiro e multiplica com a absorção", () => {
    const armor = testArmor({ absorption: 10, projectileResistance: 50, explosionResistance: 0 }).weapon.armor;
    expect(armoredDamage(40, "projetil", armor)).toBeCloseTo(18);
    expect(armoredDamage(40, "explosao", armor)).toBeCloseTo(36);
    expect(armoredDamage(40, "golpe", armor)).toBeCloseTo(36);
  });

  it("@spec:AC-358 resistência a explosões vale para C4 e mina, não para golpe", () => {
    const { cave, p1 } = setup();
    const enemy = enemyOf(cave);
    enemy.armor = testArmor({ explosionResistance: 50 });

    damagePlayer(cave, p1, enemy, 40, { how: "c4" });
    expect(enemy.health).toBe(MAX_HEALTH - 20);
    damagePlayer(cave, undefined, enemy, 20, { how: "mine" });
    expect(enemy.health).toBe(MAX_HEALTH - 30);
    damagePlayer(cave, p1, enemy, 10, SWORD);
    expect(enemy.health).toBe(MAX_HEALTH - 40);
  });

  it("@spec:AC-358 resistência a empurrão encurta o empurrão; 100% não empurra", () => {
    const { p1 } = setup();
    p1.armor = testArmor({ knockbackResistance: 50 });
    startKnockback(p1, { x: 1, y: 0 }, 4, 0);
    expect(p1.knockback?.cellsLeft).toBe(2);

    p1.knockback = undefined;
    p1.armor = testArmor({ knockbackResistance: 100 });
    startKnockback(p1, { x: 1, y: 0 }, 4, 0);
    expect(p1.knockback).toBeUndefined();

    expect(resistedPushCells(3, undefined)).toBe(3);
    expect(resistedPushCells(3, testArmor({ knockbackResistance: 50 }).weapon.armor)).toBe(2);
  });

  it("@spec:AC-359 vida extra sobe o máximo sem curar; tirar corta ao máximo de 100; morrer leva a armadura e renasce com 100", () => {
    const { cave, p1 } = setup();
    p1.health = 80;
    const extra = testArmor({ extraHealth: 30 });
    p1.backpack[0] = extra;

    expect(moveItem(p1, { area: "mochila", index: 0 }, { area: "armadura", index: 0 })).toBe(true);
    expect(maxHealthOf(p1)).toBe(130);
    expect(p1.health).toBe(80);

    p1.health = 120;
    expect(quickMove(p1, { area: "armadura", index: 0 })).toBe(true);
    expect(maxHealthOf(p1)).toBe(MAX_HEALTH);
    expect(p1.health).toBe(MAX_HEALTH);

    // be54: a armadura vai para a lápide; renasce sem ela, com a vida máxima de 100.
    const enemy = enemyOf(cave);
    enemy.armor = extra;
    expect(damagePlayer(cave, p1, enemy, 500, SWORD)).toBe("died");
    expect(respawnPlayer(cave, enemy, Infinity)).toBe(true);
    expect(enemy.armor).toBeNull();
    expect(enemy.health).toBe(MAX_HEALTH);
  });

  it("@spec:AC-360 a durabilidade cai com o dano segurado e, zerada, a armadura quebra", () => {
    const { cave, p1 } = setup();
    const enemy = enemyOf(cave);
    enemy.armor = testArmor({ absorption: 50, durability: 15 });

    damagePlayer(cave, p1, enemy, 20, SWORD);
    expect(enemy.armor?.durability).toBe(5);
    expect(enemy.health).toBe(MAX_HEALTH - 10);

    damagePlayer(cave, p1, enemy, 20, SWORD);
    expect(enemy.armor).toBeNull();
  });

  it("@spec:AC-360 as armaduras de pedra não têm durabilidade e nunca quebram", () => {
    const { cave, p1 } = setup();
    const enemy = enemyOf(cave);
    enemy.health = 10_000;
    wear(enemy, "armadura-pesada");
    for (let hit = 0; hit < 50; hit++) damagePlayer(cave, p1, enemy, 50, SWORD);
    expect(enemy.armor?.weapon.name).toBe("Armadura de Pedra Pesada");
  });

  it("@spec:AC-361 a armadura vai para a lápide ao morrer e ele renasce sem ela", () => {
    const { cave, p1 } = setup();
    const enemy = enemyOf(cave);
    wear(enemy, "armadura-leve");

    expect(damagePlayer(cave, p1, enemy, 500, SWORD)).toBe("died");
    expect(respawnPlayer(cave, enemy, Infinity)).toBe(true);

    expect(enemy.armor).toBeNull();
    expect(cave.graves.at(-1)?.armor?.weapon.name).toBe("Armadura de Pedra Leve");
  });
});
