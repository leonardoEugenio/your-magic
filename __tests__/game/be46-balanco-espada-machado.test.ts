import { attack, move, selectSlot, spawnPlayer } from "@/app/game/cave";
import { stepDashes } from "@/app/game/dash";
import { SHOP_ITEMS } from "@/app/game/shop";
import { stepSpins } from "@/app/game/spin";
import { shopStats } from "@/app/lib/shop-stats";
import { speedOf } from "@/app/lib/self-prediction";
import { buildView } from "@/app/game/vision";
import type { CavePlayer } from "@/app/types/cave";
import type { Weapon } from "@/app/types/weapon";
import { setCell, setup } from "@/test-utils/cave-fixture";

const shopWeapon = (id: string): Weapon => SHOP_ITEMS.find((item) => item.id === id)!.weapon;
const START = 10_000;

function place(player: CavePlayer, x: number, y: number) {
  player.position = { x, y };
  player.exact = { x, y };
}

// Campo aberto (linhas 1 a 7, x 1 a 18), sem as casas; p1 em (5,3) com a arma no espaço 2.
function arena(weaponId: string) {
  const ctx = setup();
  ctx.cave.structures.clear();
  ctx.cave.houses = [];
  for (let y = 1; y <= 7; y++) for (let x = 1; x <= 18; x++) setCell(ctx.cave.map, x, y, ".");
  place(ctx.p1, 5, 3);
  const weapon = shopWeapon(weaponId);
  ctx.p1.slots[1] = { weapon, progress: weapon.price, ammo: 0 };
  selectSlot(ctx.cave, "p1", 1);
  return ctx;
}

function enemy(ctx: ReturnType<typeof arena>, id: string, x: number, y: number) {
  const player = spawnPlayer(ctx.cave, id, id, "azul");
  place(player, x, y);
  return player;
}

const stat = (weapon: Weapon, label: string) => shopStats(weapon).find((s) => s.label === label)?.value;

describe("be46 — Espada mais forte", () => {
  it("@spec:AC-466 o golpe da Espada tira 28 de vida", () => {
    const ctx = arena("espada");
    const target = enemy(ctx, "a", 6, 3);
    expect(attack(ctx.cave, "p1", START, 0)).toBe("swung");
    expect(target.health).toBe(72);
  });

  it("@spec:AC-467 o dash da Espada tira 33 de vida e a loja mostra o dano do dash", () => {
    const ctx = arena("espada");
    const target = enemy(ctx, "a", 7, 3);
    attack(ctx.cave, "p1", START, 0, true);
    stepDashes(ctx.cave, START + 1000);
    expect(target.health).toBe(67);
    expect(stat(shopWeapon("espada"), "Dano do dash")).toBe("33");
  });
});

describe("be46 — Machado mais forte e giro que pega", () => {
  it("@spec:AC-468 o golpe do Machado tira 45 de vida", () => {
    const ctx = arena("machado");
    const target = enemy(ctx, "a", 6, 3);
    expect(attack(ctx.cave, "p1", START, 0)).toBe("swung");
    expect(target.health).toBe(55);
  });

  it("@spec:AC-469 o giro dura 3 s e tira 10 a cada 200 ms", () => {
    const ctx = arena("machado");
    const target = enemy(ctx, "a", 6, 3);
    expect(attack(ctx.cave, "p1", START, 0, true)).toBe("swung");
    stepSpins(ctx.cave, START + 399);
    expect(target.health).toBe(80);
    stepSpins(ctx.cave, START + 450);
    expect(target.health).toBe(70);
    stepSpins(ctx.cave, START + 2999);
    expect(ctx.p1.spinning).toBeDefined();
    stepSpins(ctx.cave, START + 3000);
    expect(ctx.p1.spinning).toBeUndefined();
    expect(stat(shopWeapon("machado"), "Giro")).toBe("3 s, 10 a cada 0,2 s");
  });

  it("@spec:AC-470 o giro acerta até 2 blocos, inclusive colado no boneco", () => {
    const ctx = arena("machado");
    const glued = enemy(ctx, "a", 5, 3);
    const twoAway = enemy(ctx, "b", 7, 3);
    const threeAway = enemy(ctx, "c", 5, 6);
    attack(ctx.cave, "p1", START, 0, true);
    expect(glued.health).toBe(90);
    expect(twoAway.health).toBe(90);
    expect(threeAway.health).toBe(100);
  });

  it("@spec:AC-471 girando, o boneco anda 1,5 vez mais rápido", () => {
    const walk = (spin: boolean) => {
      const ctx = arena("machado");
      place(ctx.p1, 2, 5);
      if (spin) attack(ctx.cave, "p1", START, 0, true);
      const before = ctx.p1.exact.x;
      for (let now = START; now < START + 1000; now += 50) move(ctx.cave, "p1", 1, 0, now);
      return ctx.p1.exact.x - before;
    };
    const normal = walk(false);
    expect(normal).toBeGreaterThan(0);
    expect(walk(true)).toBeCloseTo(normal * 1.5, 5);

    // A previsão da tela usa a mesma velocidade (senão o servidor puxa o boneco de volta).
    const ctx = arena("machado");
    expect(speedOf(buildView(ctx.cave, "p1", START))).toBe(1);
    attack(ctx.cave, "p1", START, 0, true);
    expect(speedOf(buildView(ctx.cave, "p1", START))).toBe(1.5);
  });
});
