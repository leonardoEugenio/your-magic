import { attack, move, selectSlot } from "@/app/game/cave";
import { addForgedWeapon } from "@/app/game/forge";
import { buildView } from "@/app/game/vision";
import { normalizeWeapon } from "@/app/game/weapon";
import { punchValues } from "@/app/lib/weapon-schema";
import type { Weapon } from "@/app/types/weapon";
import { getCell, setCell, setup } from "@/test-utils/cave-fixture";

function weapon(overrides: Record<string, unknown> = {}): Weapon {
  return { ...normalizeWeapon({ ...punchValues(), name: "Espada de fogo" }), price: 4, ...overrides } as Weapon;
}

// Jogador em (4,2), virado para a direita, com parede em (5,2).
function facingWall() {
  const ctx = setup();
  ctx.p1.position = { x: 4, y: 2 };
  ctx.p1.facing = "right";
  setCell(ctx.cave.map, 5, 2, "#");
  return ctx;
}

describe("forja: arma na barra", () => {
  it("@spec:AC-043 com pontos suficientes a arma vai para o primeiro espaço vazio, paga e fica selecionada", () => {
    const { cave, p1 } = setup();
    p1.points = 10;
    const outcome = addForgedWeapon(cave, "p1", weapon({ price: 4 }));

    expect(outcome).toEqual({ slot: 1, status: "pronta" });
    expect(p1.points).toBe(6);
    expect(p1.selectedSlot).toBe(1);
    const view = buildView(cave, "p1");
    expect(view.slots[1]).toBe("Espada de fogo");
    expect(view.self.weapon).toBe("Espada de fogo");
    expect(view.self.forges).toBe(1);
  });

  it("@spec:AC-049 sem pontos suficientes a arma fica em construção e leva os pontos que o jogador tinha", () => {
    const { cave, p1 } = setup();
    p1.points = 2;
    const outcome = addForgedWeapon(cave, "p1", weapon({ price: 5 }));

    expect(outcome).toEqual({ slot: 1, status: "construindo" });
    expect(p1.points).toBe(0);
    expect(p1.selectedSlot).toBe(0);
    expect(buildView(cave, "p1").slotDetails[1]).toMatchObject({ progress: 2, price: 5, status: "construindo" });
  });

  it("@spec:AC-050 quebrar parede enche a arma em construção e não o saldo", () => {
    const { cave, p1 } = facingWall();
    p1.points = 2;
    addForgedWeapon(cave, "p1", weapon({ price: 5 }));

    expect(attack(cave, "p1", 1000)).toBe("broke");
    expect(buildView(cave, "p1").slotDetails[1]).toMatchObject({ progress: 3, price: 5 });
    expect(p1.points).toBe(0);
  });

  it("@spec:AC-051 ao completar a arma fica pronta, selecionada e na mão, com o brilho roxo", () => {
    const { cave, p1 } = facingWall();
    p1.points = 4;
    addForgedWeapon(cave, "p1", weapon({ price: 5 }));
    expect(p1.selectedSlot).toBe(0);

    attack(cave, "p1", 1000);

    const view = buildView(cave, "p1");
    expect(view.slotDetails[1]).toMatchObject({ progress: 5, status: "pronta" });
    expect(view.selectedSlot).toBe(1);
    expect(view.self.weapon).toBe("Espada de fogo");
    expect(view.self.forges).toBe(1);
  });

  it("@spec:AC-052 arma em construção selecionada não bate nem enche", () => {
    const { cave } = facingWall();
    addForgedWeapon(cave, "p1", weapon({ price: 5 }));
    selectSlot(cave, "p1", 1);

    expect(attack(cave, "p1", 1000)).toBe("no-weapon");
    expect(getCell(cave.map, 5, 2)).toBe("#");
    expect(buildView(cave, "p1").slotDetails[1]?.progress).toBe(0);
    expect(buildView(cave, "p1").self.weapon).toBeNull();
  });

  it("@spec:AC-053 com várias em construção, o ponto vai para a mais à esquerda", () => {
    const { cave, p1 } = facingWall();
    p1.slots[2] = { weapon: weapon({ name: "Arco", price: 4 }), progress: 1, ammo: 0 };
    p1.slots[4] = { weapon: weapon({ name: "Lança", price: 2 }), progress: 0, ammo: 0 };

    attack(cave, "p1", 1000);

    const view = buildView(cave, "p1");
    expect(view.slotDetails[2]).toMatchObject({ progress: 2, price: 4 });
    expect(view.slotDetails[4]).toMatchObject({ progress: 0, price: 2 });
  });

  it("@spec:AC-047 barra cheia não recebe arma", () => {
    const { cave, p1 } = setup();
    for (let slot = 1; slot < 9; slot++) p1.slots[slot] = { weapon: weapon(), progress: 0, ammo: 0 };
    expect(addForgedWeapon(cave, "p1", weapon())).toBeNull();
  });
});

describe("forja: usar a arma criada", () => {
  // Corredor de (4,2) para a direita: caminho até `wallAt`, parede nela.
  function corridor(wallAt: number) {
    const ctx = setup();
    ctx.p1.position = { x: 4, y: 2 };
    ctx.p1.facing = "right";
    for (let x = 5; x < wallAt; x++) setCell(ctx.cave.map, x, 2, ".");
    setCell(ctx.cave.map, wallAt, 2, "#");
    ctx.p1.slots[1] = { weapon: weapon({ max_range: 3, price: 1 }), progress: 1, ammo: 0 };
    selectSlot(ctx.cave, "p1", 1);
    return ctx;
  }

  it("@spec:AC-059 alcance 3 quebra a primeira parede a 3 células e dá 1 ponto", () => {
    const { cave, p1 } = corridor(7);
    expect(attack(cave, "p1", 1000)).toBe("broke");
    expect(getCell(cave.map, 7, 2)).toBe(".");
    expect(p1.points).toBe(1);
  });

  it("@spec:AC-059 parede a 4 células fica fora do alcance 3; o soco segue com alcance 1", () => {
    const { cave, p1 } = corridor(8);
    expect(attack(cave, "p1", 1000)).toBe("swung");
    expect(getCell(cave.map, 8, 2)).toBe("#");

    selectSlot(cave, "p1", 0);
    move(cave, "p1", "right", 2000);
    move(cave, "p1", "right", 3000);
    move(cave, "p1", "right", 4000); // agora em (7,2), parede logo à frente
    expect(p1.position).toEqual({ x: 7, y: 2 });
    setCell(cave.map, 8, 2, ".");
    setCell(cave.map, 9, 2, "#");
    expect(attack(cave, "p1", 5000)).toBe("swung"); // a 2 células: o soco não alcança
    expect(getCell(cave.map, 9, 2)).toBe("#");
  });

  it("@spec:AC-060 o intervalo da arma vale entre golpes", () => {
    const { cave, p1 } = setup();
    p1.slots[1] = { weapon: weapon({ cooldown: 1000, price: 1 }), progress: 1, ammo: 0 };
    selectSlot(cave, "p1", 1);

    expect(attack(cave, "p1", 10000)).toBe("swung");
    expect(attack(cave, "p1", 10500)).toBe("too-soon");
    expect(attack(cave, "p1", 11000)).toBe("swung");
  });
});
