import { attack, selectSlot } from "@/app/game/cave";
import { pelletAngles } from "@/app/game/pellets";
import { setAiming } from "@/app/game/scope";
import { SHOP_ITEMS } from "@/app/game/shop";
import { MOVING_MS } from "@/app/game/spread";
import type { ShopItemId } from "@/app/types/shop";
import type { Weapon } from "@/app/types/weapon";
import { setCell, setup } from "@/test-utils/cave-fixture";

const NOW = 10_000;
const shopWeapon = (id: ShopItemId): Weapon => SHOP_ITEMS.find((item) => item.id === id)!.weapon;

// Campo aberto, p1 em (5,3) com a arma no espaço 2; o sorteio sai sempre `roll` (0 a 1).
function shooter(id: ShopItemId, roll: number) {
  const ctx = setup();
  ctx.cave.structures.clear();
  ctx.cave.houses = [];
  for (let y = 1; y <= 7; y++) for (let x = 1; x <= 18; x++) setCell(ctx.cave.map, x, y, ".");
  ctx.p1.position = { x: 5, y: 3 };
  ctx.p1.exact = { x: 5, y: 3 };
  const weapon = shopWeapon(id);
  ctx.p1.slots[1] = { weapon, progress: weapon.price, ammo: weapon.ammo_capacity };
  selectSlot(ctx.cave, "p1", 1);
  ctx.cave.random = () => roll;
  return ctx;
}

// Atira para a direita (0°) e devolve os ângulos das balas que saíram.
function shoot(ctx: ReturnType<typeof shooter>, { aiming, moving }: { aiming: boolean; moving: boolean }): number[] {
  setAiming(ctx.p1, aiming);
  ctx.p1.lastMoveAt = moving ? NOW - (MOVING_MS - 50) : NOW - (MOVING_MS + 50);
  expect(attack(ctx.cave, "p1", NOW, 0)).toBe("shot");
  return ctx.cave.projectiles.map((projectile) => projectile.angle);
}

describe("be48 — Pistola e Sniper espalham andando", () => {
  it.each([
    ["pistola", 6],
    ["sniper", 10],
  ] as const)("@spec:AC-483 %s espalha até %i° andando e sai reta parada", (id, limit) => {
    expect(shoot(shooter(id, 1), { aiming: false, moving: true })).toEqual([limit]);
    expect(shoot(shooter(id, 0), { aiming: false, moving: true })).toEqual([-limit]);
    expect(shoot(shooter(id, 1), { aiming: true, moving: true })).toEqual([limit]);
    expect(shoot(shooter(id, 0.5), { aiming: false, moving: true })).toEqual([0]);
    expect(shoot(shooter(id, 1), { aiming: false, moving: false })).toEqual([0]);
    expect(shoot(shooter(id, 1), { aiming: true, moving: false })).toEqual([0]);
    expect(shopWeapon("sniper").inaccuracy).toBeGreaterThan(shopWeapon("pistola").inaccuracy!);
  });

  it("@spec:AC-484 o Arco e a Shotgun atiram como antes, mesmo andando e sem mirar", () => {
    expect(shoot(shooter("arco", 1), { aiming: false, moving: true })).toEqual([0]);
    const shotgun = shooter("shotgun", 1);
    expect(shoot(shotgun, { aiming: false, moving: true })).toEqual(pelletAngles(shopWeapon("shotgun"), 0));
  });
});
