import { attack, selectSlot } from "@/app/game/cave";
import { GROUND_ITEM_LIMIT, detonate } from "@/app/game/charge";
import { buildView } from "@/app/game/vision";
import { normalizeWeapon } from "@/app/game/weapon";
import { punchValues } from "@/app/lib/weapon-schema";
import type { Cave, CavePlayer } from "@/app/types/cave";
import type { Weapon } from "@/app/types/weapon";
import { setup } from "@/test-utils/cave-fixture";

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

// Enche o chão com `count` C4 de outro jogador, longe de p1.
function fillGround(cave: Cave, count: number, ownerId = "outro") {
  for (let i = 0; i < count; i++) {
    cave.charges.push({ id: 10_000 + i, ownerId, position: { x: 14, y: 4 }, weapon: c4() });
  }
}

describe("be31 — C4 fantasma", () => {
  it("@spec:AC-316 dois C4 na mesma célula viram uma posição só na tela", () => {
    const { cave } = withC4();
    expect(attack(cave, "p1", 1000)).toBe("planted");
    expect(attack(cave, "p1", 5000)).toBe("planted");
    expect(cave.charges).toHaveLength(2);
    const view = buildView(cave, "p1", 5000);
    expect(view.charges).toHaveLength(1);
  });
});

describe("be31 — limite de itens no chão", () => {
  it("@spec:AC-318 com 20 C4 no chão, plantar é recusado sem gastar carga e avisa", () => {
    const { cave, p1 } = withC4();
    expect(GROUND_ITEM_LIMIT).toBe(20);
    fillGround(cave, 20);
    expect(attack(cave, "p1", 1000)).toBe("ground-full");
    expect(cave.charges).toHaveLength(20);
    expect(p1.slots[1]?.ammo).toBe(3);
    expect(cave.notices).toContainEqual({ code: "GROUND_FULL", playerId: "p1" });
  });

  it("@spec:AC-319 construções não contam no limite", () => {
    const { cave } = withC4();
    for (let x = 1; x <= 18; x++) cave.structures.set(1 * cave.map.width + x, { type: "muro", team: "azul", health: 300, ownerId: "outro" });
    fillGround(cave, 19);
    expect(attack(cave, "p1", 1000)).toBe("planted");
    expect(cave.charges).toHaveLength(20);
  });

  it("@spec:AC-320 explodir libera espaço no chão", () => {
    const { cave, p1 } = withC4();
    fillGround(cave, 20);
    expect(attack(cave, "p1", 1000)).toBe("ground-full");
    detonate(cave, "outro", 1000);
    takeBackFromGrave(cave, p1);
    expect(attack(cave, "p1", 5000)).toBe("planted");
    expect(cave.charges).toHaveLength(1);
  });
});

// be54: quem morre na explosão deixa a barra na lápide; estes testes só querem o C4 de volta na mão.
function takeBackFromGrave(cave: Cave, player: CavePlayer): void {
  const grave = cave.graves.find((candidate) => candidate.ownerId === player.id);
  if (grave) player.slots = grave.slots;
}

describe("be31 — no máximo 2 C4 empilhados", () => {
  it("@spec:AC-321 o terceiro C4 na mesma célula é recusado sem gastar carga e avisa", () => {
    const { cave, p1 } = withC4();
    expect(attack(cave, "p1", 1000)).toBe("planted");
    expect(attack(cave, "p1", 5000)).toBe("planted");
    expect(attack(cave, "p1", 9000)).toBe("cell-full");
    expect(cave.charges).toHaveLength(2);
    expect(p1.slots[1]?.ammo).toBe(1);
    expect(cave.notices).toContainEqual({ code: "CELL_FULL", playerId: "p1" });
  });

  it("@spec:AC-321 C4 de outro jogador também conta na pilha", () => {
    const { cave } = withC4();
    fillGround(cave, 2, "outro");
    for (const charge of cave.charges) charge.position = { x: 6, y: 3 };
    expect(attack(cave, "p1", 1000)).toBe("cell-full");
  });

  it("@spec:AC-322 depois de explodir os 2, dá para plantar de novo na célula", () => {
    const { cave, p1 } = withC4();
    p1.slots[1]!.ammo = 5;
    expect(attack(cave, "p1", 1000)).toBe("planted");
    expect(attack(cave, "p1", 5000)).toBe("planted");
    detonate(cave, "p1", 6000);
    p1.health = 100;
    p1.dead = undefined;
    takeBackFromGrave(cave, p1);
    expect(attack(cave, "p1", 9000)).toBe("planted");
    expect(attack(cave, "p1", 13000)).toBe("planted");
    expect(cave.charges).toHaveLength(2);
  });
});
