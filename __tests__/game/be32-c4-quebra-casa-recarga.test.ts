import { createCave, selectSlot, spawnPlayer } from "@/app/game/cave";
import { detonate } from "@/app/game/charge";
import { reload } from "@/app/game/projectile";
import { buyItem, shopItem } from "@/app/game/shop";
import { structureAt } from "@/app/game/structures";
import { generateMap } from "@/app/game/map";
import { buildView } from "@/app/game/vision";
import { AMMO_ERROR_MESSAGES } from "@/app/lib/room-messages";
import type { Cave } from "@/app/types/cave";
import { STRUCTURES, type StructureType } from "@/app/types/structure";
import { setCell, setup } from "@/test-utils/cave-fixture";

// O C4 de verdade, como a loja vende.
const C4 = shopItem("c4").weapon;

// p1 (vermelho) em (6,3); a construção inimiga (azul) fica colada, em (7,3).
function arena() {
  const ctx = setup();
  ctx.p1.position = { x: 6, y: 3 };
  ctx.p1.exact = { x: 6, y: 3 };
  return ctx;
}

function putStructure(cave: Cave, type: StructureType, x: number, y: number) {
  setCell(cave.map, x, y, ".");
  cave.structures.set(y * cave.map.width + x, { type, team: "azul", health: STRUCTURES[type].health, ownerId: "outro" });
}

function plantC4(cave: Cave, count: number, x = 6, y = 3) {
  for (let i = 0; i < count; i++) {
    cave.charges.push({ id: 90_000 + cave.charges.length + i, ownerId: "p1", position: { x, y }, weapon: C4 });
  }
}

// p1 com o C4 vazio na mão.
function withEmptyC4(points: number, industrial: number) {
  const ctx = arena();
  ctx.p1.slots[1] = { weapon: C4, progress: C4.price, ammo: 0 };
  selectSlot(ctx.cave, "p1", 1);
  ctx.p1.points = points;
  ctx.p1.industrial = industrial;
  return ctx;
}

describe("be32 — C4 derruba construções e a casa", () => {
  it("@spec:AC-323 2 C4 juntos derrubam um muro", () => {
    const { cave } = arena();
    putStructure(cave, "muro", 7, 3);
    plantC4(cave, 2);
    detonate(cave, "p1", 1000);
    expect(structureAt(cave, 7, 3)).toBeUndefined();
  });

  it("@spec:AC-324 2 C4 juntos derrubam a porta da casa", () => {
    const { cave } = arena();
    putStructure(cave, "porta", 7, 3);
    plantC4(cave, 2);
    detonate(cave, "p1", 1000);
    expect(structureAt(cave, 7, 3)).toBeUndefined();
  });

  it("@spec:AC-325 a parede da casa aguenta 2 C4 e cai no terceiro", () => {
    const { cave } = arena();
    putStructure(cave, "parede_casa", 7, 3);
    plantC4(cave, 2);
    detonate(cave, "p1", 1000);
    expect(structureAt(cave, 7, 3)?.type).toBe("parede_casa");

    plantC4(cave, 1);
    detonate(cave, "p1", 2000);
    expect(structureAt(cave, 7, 3)).toBeUndefined();
  });

  // be52: o muro passou a cair com 1 C4 colado (AC-508); a porta segue aguentando.
  it("@spec:AC-326 1 C4 sozinho não derruba a porta", () => {
    const { cave } = arena();
    putStructure(cave, "porta", 5, 3);
    plantC4(cave, 1);
    detonate(cave, "p1", 1000);
    expect(structureAt(cave, 5, 3)?.health).toBe(STRUCTURES.porta.health - 100);
  });
});

describe("be32 — C4 custa matéria e material industrial", () => {
  // A loja só vende para quem está perto da loja da própria casa: p1 fica em cima dela.
  it("@spec:AC-327 a loja vende o C4 por 20 de matéria mais 5 industrial", () => {
    const cave = createCave(generateMap(42));
    const p1 = spawnPlayer(cave, "p1", "merlin", "vermelho");
    const house = cave.houses.find((candidate) => candidate.team === "vermelho")!;
    p1.position = { ...house.shop };
    p1.exact = { ...house.shop };
    p1.points = 20;
    p1.industrial = 4;
    expect(buyItem(cave, "p1", "c4")).toBe("no-industrial");
    expect(p1.points).toBe(20);

    p1.industrial = 5;
    expect(buyItem(cave, "p1", "c4")).toBe("bought");
    expect(p1.points).toBe(0);
    expect(p1.industrial).toBe(0);
  });

  it("@spec:AC-328 recarregar o C4 custa 20 de matéria mais 5 industrial", () => {
    const { cave, p1 } = withEmptyC4(20, 5);
    expect(reload(cave, "p1")).toBe("reloaded");
    expect(p1.slots[1]?.ammo).toBe(C4.ammo_capacity);
    expect(p1.points).toBe(0);
    expect(p1.industrial).toBe(0);
  });

  it("@spec:AC-329 sem material industrial, a recarga do C4 é recusada", () => {
    const { cave, p1 } = withEmptyC4(20, 4);
    expect(reload(cave, "p1")).toBe("no-industrial");
    expect(p1.slots[1]?.ammo).toBe(0);
    expect(p1.points).toBe(20);
    expect(p1.industrial).toBe(4);
    expect(AMMO_ERROR_MESSAGES.SEM_INDUSTRIAL).toBe("Sem material industrial para a recarga");
  });

  it("@spec:AC-330 a tela mostra o custo da recarga com o material industrial", () => {
    const { cave } = withEmptyC4(0, 0);
    const slot = buildView(cave, "p1", 1000).slotDetails[1];
    expect(slot).toMatchObject({ ammoCost: 20, ammoIndustrialCost: 5 });
  });
});
