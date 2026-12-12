import { createCave, spawnPlayer } from "@/app/game/cave";
import { BASE_BUILDINGS, buildingSpot, repair } from "@/app/game/base-buildings";
import { generateMap } from "@/app/game/map";
import { buyItem, SHOP_ITEMS } from "@/app/game/shop";
import { build, dismantle, hitStructure, structureAt } from "@/app/game/structures";
import { buildView } from "@/app/game/vision";
import { createCaveSession } from "@/app/services/cave-session";
import { BUILDABLE_TYPES, STRUCTURES } from "@/app/types/structure";
import type { Cave, CavePlayer, Position } from "@/app/types/cave";
import type { Team } from "@/app/types/room";
import { place } from "@/test-utils/cave-fixture";

// be61: o armazém já nasce quebrado na casa e o time o conserta com F.

const houseOf = (cave: Cave, team: Team) => cave.houses.find((house) => house.team === team)!;
const spotOf = (cave: Cave, team: Team) => buildingSpot(houseOf(cave, team), "armazem");

// Partida nova com um jogador vermelho ao lado do armazém quebrado.
function setup() {
  const cave = createCave(generateMap(7));
  const player = spawnPlayer(cave, "p1", "merlin", "vermelho");
  const spot = spotOf(cave, "vermelho");
  place(player, spot.x - 1, spot.y + 1);
  return { cave, player, spot };
}
// Conserta pelo F, com o jogador já ao lado.
const repairAll = (cave: Cave, player: CavePlayer) => repair(cave, Object.assign(player, { points: BASE_BUILDINGS.armazem.cost.materiais }));
const hintOf = (cave: Cave, id: string) => buildView(cave, id).repairHint;

describe("be61 — armazém quebrado", () => {
  it("@spec:AC-557 cada casa nasce com o armazém quebrado no canto de cima do lado da porta", () => {
    const { cave } = setup();
    const { vermelho, azul } = cave.map.flags; // As bandeiras ficam no meio das casas.
    // Vermelho: superior direito; azul: superior esquerdo (a loja fica no outro canto de cima).
    expect(spotOf(cave, "vermelho")).toEqual({ x: vermelho.x + 2, y: vermelho.y - 2 });
    expect(spotOf(cave, "azul")).toEqual({ x: azul.x - 2, y: azul.y - 2 });
    for (const team of ["vermelho", "azul"] as const) {
      const { x, y } = spotOf(cave, team);
      expect(structureAt(cave, x, y)).toMatchObject({ type: "armazem_quebrado", team });
      expect(STRUCTURES.armazem_quebrado.art).toBe("structure/armazem_quebrado");
      expect({ x, y }).not.toEqual(houseOf(cave, team).shop);
    }
  });

  it("@spec:AC-557 sem consertar não há estoque nem construção, e o armazém não se vende nem se constrói", () => {
    const { cave, player } = setup();
    expect(cave.warehouses).toEqual({ vermelho: null, azul: null });
    expect(buildView(cave, "p1").warehouse).toBeUndefined();
    const flag = cave.map.flags.vermelho;
    place(player, flag.x + 4, flag.y);
    player.points = 1000;
    expect(build(cave, "p1", "muro", flag.x + 5, flag.y)).toBe("no-warehouse");
    expect(SHOP_ITEMS.map((item) => item.id as string)).not.toContain("armazem");
    expect(BUILDABLE_TYPES as readonly string[]).not.toContain("armazem");
    place(player, houseOf(cave, "vermelho").shop.x, houseOf(cave, "vermelho").shop.y + 1);
    expect(() => buyItem(cave, "p1", "armazem" as never)).toThrow();
  });

  it("@spec:AC-558 perto do armazém quebrado a view diz o que ainda falta e onde", () => {
    const { cave, player, spot } = setup();
    expect(BASE_BUILDINGS.armazem.name).toBe("o Armazém");
    expect(hintOf(cave, "p1")).toEqual({ building: "armazem", missing: { materiais: 60, industrial: 0 }, at: spot });
    player.points = 25;
    repair(cave, player);
    expect(hintOf(cave, "p1")?.missing).toEqual({ materiais: 35, industrial: 0 });
  });

  it("@spec:AC-558 quem está fora da casa, longe, no telhado, morto ou é do outro time não recebe o convite", () => {
    const { cave, player, spot } = setup();
    place(player, spot.x, spot.y - 2); // Colado, mas do lado de fora da parede.
    expect(hintOf(cave, "p1")).toBeUndefined();
    place(player, spot.x - 3, spot.y + 1); // Dentro do cômodo, além do alcance.
    expect(hintOf(cave, "p1")).toBeUndefined();
    place(player, spot.x - 1, spot.y + 1);
    player.floor = 1;
    expect(hintOf(cave, "p1")).toBeUndefined();
    player.floor = 0;
    player.dead = { until: Number.MAX_SAFE_INTEGER } as CavePlayer["dead"];
    expect(hintOf(cave, "p1")).toBeUndefined();
    const enemy = spawnPlayer(cave, "p2", "morgana", "azul");
    place(enemy, spot.x - 1, spot.y + 1);
    expect(hintOf(cave, "p2")).toBeUndefined();
    enemy.points = 100;
    expect(repair(cave, enemy)).toBe(false);
    expect(enemy.points).toBe(100);
  });

  it("@spec:AC-558 perto da loja e do armazém, o F vale para o mais perto (no empate, a loja)", () => {
    const { cave, player, spot } = setup();
    const { shop } = houseOf(cave, "vermelho");
    const middle: Position = { x: (shop.x + spot.x) / 2, y: shop.y };
    place(player, middle.x, middle.y);
    expect(buildView(cave, "p1").shopNear).toBe(true);
    expect(hintOf(cave, "p1")).toBeUndefined();
    player.exact = { x: middle.x + 0.1, y: middle.y };
    expect(buildView(cave, "p1").shopNear).toBeUndefined();
    expect(hintOf(cave, "p1")?.building).toBe("armazem");
  });

  it("@spec:AC-559 o F entrega o que o jogador tem, até completar, e o armazém fica inteiro e vazio", () => {
    const { cave, player, spot } = setup();
    player.points = 25;
    expect(repair(cave, player)).toBe(true);
    expect(player.points).toBe(0);
    expect(cave.warehouses.vermelho).toBeNull();
    expect(structureAt(cave, spot.x, spot.y)?.type).toBe("armazem_quebrado");
    // Outro aliado completa: o que já foi entregue vale para o time todo, e nunca se cobra a mais.
    const ally = spawnPlayer(cave, "p3", "nimue", "vermelho");
    place(ally, spot.x - 1, spot.y + 1);
    ally.points = 100;
    expect(repair(cave, ally)).toBe(true);
    expect(ally.points).toBe(65);
    expect(structureAt(cave, spot.x, spot.y)).toMatchObject({ type: "armazem", team: "vermelho", health: STRUCTURES.armazem.health });
    expect(cave.warehouses.vermelho).toEqual({ at: spot, points: 0, industrial: 0, ammoStock: { leve: 0, media: 0, pesada: 0 } });
    expect(buildView(cave, "p3").warehouse).toMatchObject({ near: true, points: 0 });
    expect(hintOf(cave, "p3")).toBeUndefined();
  });

  it("@spec:AC-559 sem nada do que falta, o F não gasta nada e a tela avisa", () => {
    const { cave, player } = setup();
    player.industrial = 30;
    expect(repair(cave, player)).toBe(true);
    expect(player.industrial).toBe(30);
    expect(cave.notices).toEqual([{ code: "NO_REPAIR_MATERIAL", playerId: "p1" }]);
  });

  it("@spec:AC-559 o F do servidor (interact) conserta quem está ao alcance", () => {
    let clock = 0;
    const game = createCaveSession({ seed: 7, now: () => clock, generateWeapon: jest.fn() });
    game.enter("p1", "merlin", "vermelho");
    // Nasce na fileira de cima do cômodo, ao lado da loja e longe do armazém: o F não faz nada.
    expect(game.interact("p1")).toBe(false);
    game.setCheat("p1", "infinitePoints", true);
    game.cheatTick("p1"); // Depois anda em direção à porta até ficar ao lado do armazém.
    for (let seq = 0; seq < 40 && game.viewFor("p1")!.selfAt!.x < generateMap(7).flags.vermelho.x + 1; seq++) {
      clock += 1000;
      game.move("p1", 1, 0, seq);
    }
    expect(game.viewFor("p1")!.repairHint?.building).toBe("armazem");
    expect(game.interact("p1")).toBe(true);
    expect(game.viewFor("p1")!.warehouse).toMatchObject({ near: true, points: 0 });
  });
  it("@spec:AC-560 destruído por um inimigo, volta a quebrado, o estoque se perde e o conserto recomeça", () => {
    const { cave, player, spot } = setup();
    repairAll(cave, player);
    cave.warehouses.vermelho!.points = 200;
    const enemy = spawnPlayer(cave, "p2", "morgana", "azul");
    hitStructure(cave, enemy, spot.x, spot.y, STRUCTURES.armazem.health);
    expect(structureAt(cave, spot.x, spot.y)).toMatchObject({ type: "armazem_quebrado", team: "vermelho", indestructible: true });
    expect(cave.warehouses.vermelho).toBeNull();
    expect(hintOf(cave, "p1")?.missing).toEqual({ materiais: 60, industrial: 0 });
    hitStructure(cave, enemy, spot.x, spot.y, 10_000); // Quebrado, não apanha mais.
    expect(structureAt(cave, spot.x, spot.y)?.type).toBe("armazem_quebrado");
    repairAll(cave, player);
    expect(cave.warehouses.vermelho?.points).toBe(0);
  });

  it("@spec:AC-560 o próprio time não desmonta o armazém, quebrado ou consertado", () => {
    const { cave, player, spot } = setup();
    expect(dismantle(cave, "p1", spot.x, spot.y)).toBe("indestructible");
    repairAll(cave, player);
    cave.warehouses.vermelho!.points = 200;
    expect(dismantle(cave, "p1", spot.x, spot.y)).toBe("indestructible");
    expect(structureAt(cave, spot.x, spot.y)?.type).toBe("armazem");
    expect(cave.warehouses.vermelho?.points).toBe(200);
    expect(player.points).toBe(0);
  });
});
