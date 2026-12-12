import { spawnPlayer } from "@/app/game/cave";
import { LOOT_MS, startLooting, stepGraves } from "@/app/game/grave";
import { damagePlayer, respawnPlayer } from "@/app/game/health";
import { createLobby, lobbyView } from "@/app/game/lobby";
import { shopItem } from "@/app/game/shop";
import { buildView } from "@/app/game/vision";
import type { Cave, CavePlayer } from "@/app/types/cave";
import type { LootRule } from "@/app/types/loot";
import type { ShopItemId } from "@/app/types/shop";
import type { WeaponSlot } from "@/app/types/weapon";
import { place, setup } from "@/test-utils/cave-fixture";

// be56: quanto se perde ao morrer é a regra da sala (cave.lootRule).

const SWORD = { how: "weapon", weapon: "Espada" } as const;

function item(id: ShopItemId): WeaponSlot {
  const { weapon } = shopItem(id);
  return { weapon, progress: weapon.price, ammo: 0 };
}

// p1 (vermelho) em (3,3) e a vítima azul em (4,3) com 4 itens (barra, mochila e armadura), 101 materiais e 7 de industrial.
function scene(lootRule: LootRule): { cave: Cave; p1: CavePlayer; victim: CavePlayer } {
  const { cave, p1 } = setup();
  cave.lootRule = lootRule;
  place(p1, 3, 3);
  const victim = spawnPlayer(cave, "p2", "morgana", "azul");
  place(victim, 4, 3);
  victim.slots[0] = item("espada");
  victim.slots[4] = item("machado");
  victim.backpack[5] = item("picareta");
  victim.armor = item("armadura-leve");
  victim.points = 101;
  victim.industrial = 7;
  return { cave, p1, victim };
}

function kill(cave: Cave, killer: CavePlayer, victim: CavePlayer): void {
  expect(damagePlayer(cave, killer, victim, 500, SWORD)).toBe("died");
}

// Cada item com o lugar onde está, para comparar antes e depois.
function places(owner: { slots: (WeaponSlot | null)[]; backpack: (WeaponSlot | null)[]; armor: WeaponSlot | null }): string[] {
  const named = (area: string, slot: WeaponSlot | null, index: number) => (slot ? [`${area} ${index} ${slot.weapon.name}`] : []);
  return [
    ...owner.slots.flatMap((slot, index) => named("barra", slot, index)),
    ...owner.backpack.flatMap((slot, index) => named("mochila", slot, index)),
    ...named("armadura", owner.armor, 0),
  ];
}

describe("be56 regra de saque na morte", () => {
  it("@spec:AC-529 a sala guarda a regra, todos a recebem no lobby e o padrão é o saque completo com materiais", () => {
    const host = { id: "h1", username: "merlin" };
    const lootRule: LootRule = { mode: "parcial", percent: 30, loseMaterials: true };
    const chosen = createLobby("ABCDE", host, { name: "", isPrivate: false, lootRule });
    if (!chosen.ok) throw new Error(chosen.error);
    expect(lobbyView(chosen.value, "h1").lootRule).toEqual(lootRule);
    expect(lobbyView(chosen.value, "outro").lootRule).toEqual(lootRule);

    const untouched = createLobby("ABCDF", host, { name: "", isPrivate: false });
    expect(untouched.ok && untouched.value.lootRule).toEqual({ mode: "completo", loseMaterials: true });
  });

  it("@spec:AC-531 saque completo leva todos os itens e metade dos materiais e do industrial", () => {
    const { cave, p1, victim } = scene({ mode: "completo", loseMaterials: true });
    const before = places(victim);
    kill(cave, p1, victim);

    const grave = cave.graves[0];
    expect(places(grave)).toEqual(before);
    expect(places(victim)).toEqual([]);
    expect([grave.points, grave.industrial]).toEqual([50, 3]);
    expect([victim.points, victim.industrial]).toEqual([51, 4]);
  });

  it("@spec:AC-532 saque parcial leva a porcentagem dos itens, sorteados, e os outros ficam no mesmo lugar", () => {
    const { cave, p1, victim } = scene({ mode: "parcial", percent: 50, loseMaterials: true });
    const before = places(victim);
    // Sorteio fixo: sempre o primeiro da lista que sobrou (barra 0 e barra 4).
    cave.random = () => 0;
    kill(cave, p1, victim);
    respawnPlayer(cave, victim, Infinity);

    expect(places(cave.graves[0])).toEqual(before.slice(0, 2));
    expect(places(victim)).toEqual(before.slice(2));

    // Outro sorteio, outros itens.
    const other = scene({ mode: "parcial", percent: 50, loseMaterials: true });
    other.cave.random = () => 0.99;
    kill(other.cave, other.p1, other.victim);
    expect(places(other.victim)).toEqual(before.slice(0, 2));
  });

  it("@spec:AC-532 a quantidade de itens perdidos arredonda para o inteiro mais próximo (0,5 sobe)", () => {
    // Com 4 itens: 1% = 0,04 → 0; 37% = 1,48 → 1; 38% = 1,52 → 2; 62% = 2,48 → 2; 63% = 2,52 → 3; 100% → 4.
    for (const [percent, lost] of [[1, 0], [37, 1], [38, 2], [62, 2], [63, 3], [100, 4]]) {
      const { cave, p1, victim } = scene({ mode: "parcial", percent, loseMaterials: false });
      kill(cave, p1, victim);
      expect(places(cave.graves[0])).toHaveLength(lost);
      expect(places(victim)).toHaveLength(4 - lost);
    }
    // 0,5 sobe: 50% de 1 item = 1.
    const { cave, p1, victim } = scene({ mode: "parcial", percent: 50, loseMaterials: false });
    victim.slots.fill(null);
    victim.backpack.fill(null);
    kill(cave, p1, victim);
    expect(places(victim)).toEqual([]);
  });

  it("@spec:AC-533 no saque parcial, materiais e industrial perdem a mesma porcentagem, arredondada para baixo", () => {
    const { cave, p1, victim } = scene({ mode: "parcial", percent: 30, loseMaterials: true });
    kill(cave, p1, victim);

    expect([cave.graves[0].points, cave.graves[0].industrial]).toEqual([30, 2]);
    expect([victim.points, victim.industrial]).toEqual([71, 5]);
  });

  it("@spec:AC-534 sem 'Perder materiais', materiais e industrial ficam com o jogador e só os itens vão para a lápide", () => {
    const rules: [LootRule, number][] = [
      [{ mode: "completo", loseMaterials: false }, 4],
      [{ mode: "parcial", percent: 50, loseMaterials: false }, 2],
    ];
    for (const [rule, lost] of rules) {
      const { cave, p1, victim } = scene(rule);
      kill(cave, p1, victim);

      expect(places(cave.graves[0])).toHaveLength(lost);
      expect([cave.graves[0].points, cave.graves[0].industrial]).toEqual([0, 0]);
      expect([victim.points, victim.industrial]).toEqual([101, 7]);
    }
  });

  it("@spec:AC-535 sem saque não há lápide e o jogador renasce com tudo", () => {
    const { cave, p1, victim } = scene({ mode: "sem-saque" });
    const before = places(victim);
    kill(cave, p1, victim);

    expect(cave.graves).toEqual([]);
    expect(startLooting(cave, p1, 0)).toBe(false);
    expect(buildView(cave, "p1").lootHint).toBeUndefined();

    expect(respawnPlayer(cave, victim, Infinity)).toBe(true);
    expect(buildView(cave, "p1").graves).toEqual([]);
    expect(places(victim)).toEqual(before);
    expect([victim.points, victim.industrial]).toEqual([101, 7]);
  });

  it("@spec:AC-536 quem completa o saque recebe o material industrial junto e a lápide fica zerada", () => {
    const { cave, p1, victim } = scene({ mode: "completo", loseMaterials: true });
    p1.industrial = 1;
    kill(cave, p1, victim);
    const grave = cave.graves[0];

    expect(startLooting(cave, p1, 0)).toBe(true);
    stepGraves(cave, LOOT_MS);
    expect([p1.points, p1.industrial]).toEqual([50, 4]);
    expect([grave.points, grave.industrial]).toEqual([0, 0]);
  });

  it("@spec:AC-536 uma lápide só com material industrial ainda pode ser saqueada", () => {
    const { cave, p1, victim } = scene({ mode: "completo", loseMaterials: true });
    victim.slots.fill(null);
    victim.backpack.fill(null);
    victim.armor = null;
    victim.points = 0;
    kill(cave, p1, victim);

    expect(startLooting(cave, p1, 0)).toBe(true);
    stepGraves(cave, LOOT_MS);
    expect(p1.industrial).toBe(3);
  });
});
