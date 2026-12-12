import { spawnPlayer } from "@/app/game/cave";
import { GRAVE_LIFE_MS, GRAVE_MAX, LOOT_MS, lootItem, startLooting, stepGraves } from "@/app/game/grave";
import { damagePlayer, respawnPlayer } from "@/app/game/health";
import { shopItem } from "@/app/game/shop";
import { buildView } from "@/app/game/vision";
import type { ShopItemId } from "@/app/types/shop";
import type { Cave, CavePlayer, Grave } from "@/app/types/cave";
import type { WeaponSlot } from "@/app/types/weapon";
import { place, setup } from "@/test-utils/cave-fixture";

// be54: ao morrer, os itens e metade dos materiais ficam numa lápide que qualquer um saqueia (F, 3 s).
// be56: quanto se perde é a regra da sala; aqui vale o padrão (saque completo, com materiais e industrial).

const SWORD = { how: "weapon", weapon: "Espada" } as const;

function item(id: ShopItemId): WeaponSlot {
  const { weapon } = shopItem(id);
  return { weapon, progress: weapon.price, ammo: 0 };
}

// p1 (vermelho) em (3,3) e a vítima azul colada em (4,3), com espada, picareta na mochila, armadura e 101 materiais.
function scene(): { cave: Cave; p1: CavePlayer; victim: CavePlayer } {
  const { cave, p1 } = setup();
  place(p1, 3, 3);
  const victim = spawnPlayer(cave, "p2", "morgana", "azul");
  place(victim, 4, 3);
  victim.slots[0] = item("espada");
  victim.backpack[5] = item("picareta");
  victim.armor = item("armadura-leve");
  victim.points = 101;
  victim.industrial = 7;
  return { cave, p1, victim };
}

function kill(cave: Cave, killer: CavePlayer, victim: CavePlayer): Grave {
  expect(damagePlayer(cave, killer, victim, 500, SWORD)).toBe("died");
  return cave.graves.at(-1)!;
}

// Aperta F e espera os 3 s: os materiais vêm e o painel abre.
function loot(cave: Cave, player: CavePlayer, now: number): void {
  expect(startLooting(cave, player, now)).toBe(true);
  stepGraves(cave, now + LOOT_MS);
}

describe("be54 lápide ao morrer", () => {
  it("@spec:AC-513 ao morrer, os itens e metade dos materiais vão para a lápide e ele renasce só com o soco", () => {
    const { cave, p1, victim } = scene();
    const grave = kill(cave, p1, victim);

    expect(grave.at).toEqual({ x: 4, y: 3 });
    expect(grave.slots[0]?.weapon.name).toBe(item("espada").weapon.name);
    expect(grave.backpack[5]?.weapon.name).toBe(item("picareta").weapon.name);
    expect(grave.armor?.weapon.name).toBe("Armadura de Pedra Leve");
    expect(grave.points).toBe(50);
    expect(victim.points).toBe(51);
    expect(grave.industrial).toBe(3);
    expect(victim.industrial).toBe(4);

    expect(respawnPlayer(cave, victim, Infinity)).toBe(true);
    expect(victim.slots.every((slot) => slot === null)).toBe(true);
    expect(victim.backpack.every((slot) => slot === null)).toBe(true);
    expect(victim.armor).toBeNull();
  });

  it("@spec:AC-514 a lápide some 1 minuto depois de cair, com o que tiver dentro", () => {
    const { cave, p1, victim } = scene();
    const grave = kill(cave, p1, victim);
    const fellAt = grave.expiresAt - GRAVE_LIFE_MS;

    stepGraves(cave, fellAt + GRAVE_LIFE_MS - 1);
    expect(cave.graves).toHaveLength(1);
    stepGraves(cave, fellAt + GRAVE_LIFE_MS);
    expect(cave.graves).toHaveLength(0);
    expect(p1.points).toBe(0);
  });

  it("@spec:AC-515 o mapa guarda no máximo 10 lápides; a mais antiga sai", () => {
    const { cave, p1, victim } = scene();
    const first = kill(cave, p1, victim);
    for (let index = 1; index <= GRAVE_MAX; index++) {
      respawnPlayer(cave, victim, Infinity);
      victim.health = 1;
      kill(cave, p1, victim);
    }
    expect(cave.graves).toHaveLength(GRAVE_MAX);
    expect(cave.graves.some((grave) => grave.id === first.id)).toBe(false);
  });

  it("@spec:AC-516 a view traz a lápide de quem já renasceu, e não a de quem ainda está caído", () => {
    const { cave, p1, victim } = scene();
    const grave = kill(cave, p1, victim);

    expect(buildView(cave, "p1").graves).toEqual([]);
    respawnPlayer(cave, victim, Infinity);
    const view = buildView(cave, "p1");
    expect(view.graves).toEqual([{ id: grave.id, x: 4 - view.origin.x, y: 3 - view.origin.y, owner: "morgana" }]);
  });
});

describe("be54 saquear a lápide", () => {
  it("@spec:AC-517 perto da lápide, a view traz o convite do F (inimigo, aliado ou o dono)", () => {
    const { cave, p1, victim } = scene();
    kill(cave, p1, victim);
    expect(buildView(cave, "p1").lootHint).toEqual({ at: { x: 4, y: 3 } });

    // Longe (mais de 1,5 célula): sem convite.
    place(p1, 1, 1);
    expect(buildView(cave, "p1").lootHint).toBeUndefined();

    // O próprio dono, renascido e de volta à lápide, também saqueia.
    respawnPlayer(cave, victim, Infinity);
    place(victim, 5, 3);
    expect(buildView(cave, "p2").lootHint).toEqual({ at: { x: 4, y: 3 } });
  });

  it("@spec:AC-518 F saqueia em 3 s: os segundos aparecem, os materiais vêm e o painel abre", () => {
    const { cave, p1, victim } = scene();
    const grave = kill(cave, p1, victim);

    expect(startLooting(cave, p1, 1_000)).toBe(true);
    stepGraves(cave, 2_000);
    expect(buildView(cave, "p1", 2_000).lootHint).toEqual({ at: { x: 4, y: 3 }, remainingMs: 2_000 });
    expect(p1.points).toBe(0);
    expect(p1.industrial).toBe(0);

    stepGraves(cave, 1_000 + LOOT_MS);
    expect(p1.points).toBe(50);
    expect(grave.points).toBe(0);
    expect(p1.industrial).toBe(3);
    expect(grave.industrial).toBe(0);
    const panel = buildView(cave, "p1", 1_000 + LOOT_MS).gravePanel;
    expect(panel?.owner).toBe("morgana");
    expect(panel?.slots[0]?.name).toBe(item("espada").weapon.name);
    expect(panel?.armor?.name).toBe("Armadura de Pedra Leve");
  });

  it("@spec:AC-519 afastar, morrer ou pegar a bandeira cancela o saque sem dar nada", () => {
    const cancels: ((cave: Cave, p1: CavePlayer) => void)[] = [
      (_, p1) => place(p1, 1, 1),
      (cave, p1) => damagePlayer(cave, undefined, p1, 500, SWORD),
      (_, p1) => (p1.carrying = "azul"),
      (cave) => (cave.graves = []),
    ];
    for (const cancel of cancels) {
      const { cave, p1, victim } = scene();
      const grave = kill(cave, p1, victim);
      expect(startLooting(cave, p1, 0)).toBe(true);
      cancel(cave, p1);
      stepGraves(cave, 1_000);
      expect(p1.looting).toBeUndefined();
      // Mesmo voltando a tempo, o saque recomeça do zero (nada foi entregue).
      expect(grave.points).toBe(50);
      expect(grave.industrial).toBe(3);
    }
  });

  it("@spec:AC-520 arrastar tira um item por vez para um espaço vazio onde ele cabe", () => {
    const { cave, p1, victim } = scene();
    const grave = kill(cave, p1, victim);
    loot(cave, p1, 0);
    p1.slots[1] = item("machado");

    // Espaço ocupado e lugar errado não mudam nada.
    expect(lootItem(cave, p1, grave.id, { area: "barra", index: 0 }, { area: "barra", index: 1 })).toBe(false);
    expect(lootItem(cave, p1, grave.id, { area: "armadura", index: 0 }, { area: "barra", index: 2 })).toBe(false);
    expect(lootItem(cave, p1, grave.id, { area: "barra", index: 0 }, { area: "armadura", index: 0 })).toBe(false);

    expect(lootItem(cave, p1, grave.id, { area: "barra", index: 0 }, { area: "barra", index: 2 })).toBe(true);
    expect(p1.slots[2]?.weapon.name).toBe(item("espada").weapon.name);
    expect(grave.slots[0]).toBeNull();
    expect(lootItem(cave, p1, grave.id, { area: "armadura", index: 0 }, { area: "armadura", index: 0 })).toBe(true);
    expect(p1.armor?.weapon.name).toBe("Armadura de Pedra Leve");
    expect(grave.armor).toBeNull();
  });

  it("@spec:AC-521 sem os 3 s, ou longe depois deles, o servidor recusa e o painel some", () => {
    const { cave, p1, victim } = scene();
    const grave = kill(cave, p1, victim);
    const from = { area: "barra", index: 0 } as const;
    const to = { area: "barra", index: 3 } as const;

    expect(lootItem(cave, p1, grave.id, from, to)).toBe(false);
    expect(startLooting(cave, p1, 0)).toBe(true);
    expect(lootItem(cave, p1, grave.id, from, to)).toBe(false);

    stepGraves(cave, LOOT_MS);
    place(p1, 1, 1);
    stepGraves(cave, LOOT_MS + 50);
    expect(lootItem(cave, p1, grave.id, from, to)).toBe(false);
    expect(buildView(cave, "p1", LOOT_MS + 50).gravePanel).toBeUndefined();
    expect(grave.slots[0]).not.toBeNull();
  });
});
