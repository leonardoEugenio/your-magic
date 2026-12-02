import { selectSlot } from "@/app/game/cave";
import { SHOP_ITEMS } from "@/app/game/shop";
import { MOVING_MS } from "@/app/game/spread";
import { buildView } from "@/app/game/vision";
import { heldInaccuracyOf } from "@/app/lib/scope-view";
import { CONE_HALF_LIFE_MS, CONE_LENGTH, approachSpread, coneCorners, coneTarget } from "@/app/lib/spread-cone";
import type { ShopItemId } from "@/app/types/shop";
import { setup } from "@/test-utils/cave-fixture";

// p1 com a arma da loja `id` pronta no espaço 2; devolve a view dele.
function holding(id: ShopItemId | null) {
  const ctx = setup();
  if (id) {
    const weapon = SHOP_ITEMS.find((item) => item.id === id)!.weapon;
    ctx.p1.slots[1] = { weapon, progress: weapon.price, ammo: weapon.ammo_capacity };
    selectSlot(ctx.cave, "p1", 1);
  }
  return { ...ctx, view: buildView(ctx.cave, "p1", 1000) };
}

describe("be49 — cone branco da dispersão", () => {
  it("@spec:AC-485 o cone abre com a dispersão da arma, aponta para a mira e fecha mirando parado", () => {
    expect(heldInaccuracyOf(holding("pistola").view)).toBe(6);
    expect(heldInaccuracyOf(holding("sniper").view)).toBe(10);

    expect(coneTarget(10, false, false)).toBe(10);
    expect(coneTarget(10, true, true)).toBe(10);
    expect(coneTarget(10, true, false)).toBe(0);
    expect(MOVING_MS).toBe(150);

    // Mirando para a direita (0°): a boca e as bordas a 10° para cima e para baixo.
    const [tip, up, down] = coneCorners({ x: 5, y: 3 }, 0, 10);
    expect(tip).toEqual({ x: 5, y: 3 });
    expect(up.x).toBeCloseTo(5 + CONE_LENGTH * Math.cos((10 * Math.PI) / 180));
    expect(up.y).toBeCloseTo(3 - CONE_LENGTH * Math.sin((10 * Math.PI) / 180));
    expect(down.y).toBeCloseTo(3 + CONE_LENGTH * Math.sin((10 * Math.PI) / 180));
  });

  it("@spec:AC-486 a abertura fecha e abre aos poucos, sem passar do alvo", () => {
    expect(approachSpread(10, 0, CONE_HALF_LIFE_MS)).toBeCloseTo(5);
    let open = 10;
    const seen: number[] = [];
    for (let frame = 0; frame < 60; frame++) seen.push((open = approachSpread(open, 0, 16)));
    for (let i = 1; i < seen.length; i++) expect(seen[i]).toBeLessThanOrEqual(seen[i - 1]);
    expect(Math.min(...seen)).toBeGreaterThanOrEqual(0);
    expect(seen[0]).toBeGreaterThan(5);
    expect(seen.at(-1)).toBe(0);
    expect(approachSpread(0, 6, CONE_HALF_LIFE_MS)).toBeCloseTo(3);
    expect(approachSpread(5.995, 6, 16)).toBe(6);
  });

  it("@spec:AC-487 sem cone com arma que não espalha, sem arma pronta, e nunca para os outros", () => {
    for (const id of ["arco", "shotgun", "espada", null] as const) expect(heldInaccuracyOf(holding(id).view)).toBeUndefined();
    const building = holding("sniper");
    building.p1.slots[1]!.progress = 0;
    expect(heldInaccuracyOf(buildView(building.cave, "p1", 1000))).toBeUndefined();
    // Os outros jogadores chegam como sprites: nada de dispersão na view deles.
    const { view } = holding("sniper");
    for (const other of view.players) expect(other).not.toHaveProperty("inaccuracy");
    expect(view.self).not.toHaveProperty("inaccuracy");
  });
});
