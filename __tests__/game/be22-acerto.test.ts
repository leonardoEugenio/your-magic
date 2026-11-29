import { attack, selectSlot, spawnPlayer } from "@/app/game/cave";
import { stepProjectiles } from "@/app/game/projectile";
import { buildView } from "@/app/game/vision";
import { normalizeWeapon } from "@/app/game/weapon";
import { punchValues } from "@/app/lib/weapon-schema";
import type { Team } from "@/app/types/room";
import type { Weapon } from "@/app/types/weapon";
import { setCell, setup } from "@/test-utils/cave-fixture";

// Campo aberto entre as bases, sem as casas; p1 em (3,3) com uma arma de distância de alcance 10.
function range() {
  const ctx = setup();
  ctx.cave.structures.clear();
  ctx.cave.houses = [];
  for (let y = 2; y <= 6; y++) for (let x = 2; x <= 17; x++) if (ctx.cave.map.cells[y * 20 + x] === "#") setCell(ctx.cave.map, x, y, ".");
  ctx.p1.position = { x: 3, y: 3 };
  ctx.p1.exact = { x: 3, y: 3 };
  const weapon = { ...normalizeWeapon({ ...punchValues(), name: "Arco", weapon_type: "projetil", damage: 1, max_range: 10, projectile_speed: 10, ammo_capacity: 6, ammo_cost: 1 }), price: 1, playerDamage: 10 } as Weapon;
  ctx.p1.slots[1] = { weapon, progress: 1, ammo: 6 };
  selectSlot(ctx.cave, "p1", 1);
  return ctx;
}

function target(ctx: ReturnType<typeof range>, team: Team, x: number, y: number) {
  const player = spawnPlayer(ctx.cave, `alvo-${team}`, `alvo-${team}`, team);
  player.position = { x, y };
  player.exact = { x, y };
  return player;
}

describe("be22 — o servidor conta os acertos de quem atirou", () => {
  it("@spec:AC-257 acerto em inimigo sobe o contador, que vai só na view de quem atirou; parede, alcance e aliado não contam", () => {
    const ctx = range();
    const enemy = target(ctx, "azul", 7, 3);
    expect(buildView(ctx.cave, "p1").hitsLanded).toBe(0);
    attack(ctx.cave, "p1", 1000, 0);
    stepProjectiles(ctx.cave, 2000);
    expect(enemy.health).toBe(90);
    expect(buildView(ctx.cave, "p1").hitsLanded).toBe(1);
    expect(buildView(ctx.cave, enemy.id).hitsLanded).toBe(0);

    // Aliado no caminho, tiro no fim do alcance e tiro na parede: nada conta.
    const misses = range();
    target(misses, "vermelho", 7, 3);
    attack(misses.cave, "p1", 1000, 0);
    stepProjectiles(misses.cave, 3000);
    setCell(misses.cave.map, 5, 5, "#");
    attack(misses.cave, "p1", 4000, 90 - (Math.atan2(2, 2) * 180) / Math.PI);
    stepProjectiles(misses.cave, 6000);
    expect(misses.cave.projectiles).toHaveLength(0);
    expect(buildView(misses.cave, "p1").hitsLanded).toBe(0);
  });
});
