import { attack, selectSlot, spawnPlayer } from "@/app/game/cave";
import { PROJECTILE_DEFAULT_WIDTH, projectileWidthOf, stepProjectiles } from "@/app/game/projectile";
import { buyItem, SHOP_ITEMS } from "@/app/game/shop";
import { buildView } from "@/app/game/vision";
import { normalizeWeapon } from "@/app/game/weapon";
import { punchValues } from "@/app/lib/weapon-schema";
import type { Weapon } from "@/app/types/weapon";
import { setCell, setup } from "@/test-utils/cave-fixture";

function rangedWeapon(overrides: Record<string, unknown> = {}): Weapon {
  const weapon = normalizeWeapon({ ...punchValues(), name: "Arco", weapon_type: "projetil", damage: 2, max_range: 5, projectile_speed: 10, ammo_capacity: 6, ammo_cost: 3 });
  return { ...weapon, price: 1, ...overrides } as Weapon;
}

// Corredor aberto de x 2 a 17 entre as duas bases (linhas 2 a 6), sem paredes no caminho.
function openField() {
  const ctx = setup();
  // Sem as casas em volta das bandeiras: campo aberto só de chão.
  ctx.cave.structures.clear();
  ctx.cave.houses = [];
  for (let y = 2; y <= 6; y++) for (let x = 2; x <= 17; x++) if (ctx.cave.map.cells[y * 20 + x] === "#") setCell(ctx.cave.map, x, y, ".");
  ctx.p1.position = { x: 3, y: 3 };
  ctx.p1.exact = { x: 3, y: 3 };
  return ctx;
}

function armed(overrides: Record<string, unknown>) {
  const ctx = openField();
  const weapon = rangedWeapon({ max_range: 10, ...overrides });
  ctx.p1.slots[1] = { weapon, progress: weapon.price, ammo: 6 };
  selectSlot(ctx.cave, "p1", 1);
  return ctx;
}

describe("be22 — tiro com velocidade e largura", () => {
  it("@spec:AC-243 o tiro anda velocidade × tempo, em passos de no máximo 0,25 célula", () => {
    const { cave } = armed({ projectile_speed: 8 });
    expect(attack(cave, "p1", 1000, 0)).toBe("shot");
    const start = 3;
    const positions: number[] = [cave.projectiles[0].position.x];
    for (let t = 1000; t <= 1500; t += 10) {
      stepProjectiles(cave, t);
      positions.push(cave.projectiles[0].position.x);
    }
    // Saiu 1 célula à frente; depois de 500 ms a 8 células/s andou mais 4.
    expect(cave.projectiles[0].position.x - start).toBeCloseTo(1 + 8 * 0.5, 0);
    expect(Math.abs(cave.projectiles[0].position.x - (start + 1 + 4))).toBeLessThanOrEqual(0.25);
    for (let i = 1; i < positions.length; i++) expect(positions[i] - positions[i - 1]).toBeLessThanOrEqual(0.25 + 1e-9);
  });

  it("@spec:AC-244 inimigo a até largura/2 + 0,5 da linha do voo é atingido; mais longe, não", () => {
    // Largura 0,5: alcança 0,75 célula. O tiro sai da linha 3.
    const near = armed({ projectileWidth: 0.5 });
    const enemy = spawnPlayer(near.cave, "p2", "inimigo", "azul");
    near.p1.exact = { x: 3, y: 3 };
    enemy.position = { x: 8, y: 3 };
    // Mira um pouco para baixo: a linha passa a ~0,7 célula do centro do inimigo em x = 8.
    const angle = (Math.atan2(0.7, 5) * 180) / Math.PI;
    attack(near.cave, "p1", 1000, angle);
    stepProjectiles(near.cave, 3000);
    expect(enemy.health).toBeLessThan(100);

    const far = armed({ projectileWidth: 0.2 });
    const other = spawnPlayer(far.cave, "p2", "inimigo", "azul");
    other.position = { x: 8, y: 3 };
    attack(far.cave, "p1", 1000, angle);
    stepProjectiles(far.cave, 3000);
    expect(other.health).toBe(100);

    const ally = armed({ projectileWidth: 1 });
    const friend = spawnPlayer(ally.cave, "p2", "amigo", "vermelho");
    friend.position = { x: 8, y: 3 };
    attack(ally.cave, "p1", 1000, 0);
    stepProjectiles(ally.cave, 3000);
    expect(friend.health).toBe(100);
  });

  it("@spec:AC-245 o tiro some ao gastar o alcance em campo aberto", () => {
    const { cave } = armed({ max_range: 4, projectile_speed: 8 });
    attack(cave, "p1", 1000, 0);
    stepProjectiles(cave, 1200);
    expect(cave.projectiles).toHaveLength(1);
    expect(buildView(cave, "p1").projectiles).toHaveLength(1);
    stepProjectiles(cave, 2000);
    expect(cave.projectiles).toHaveLength(0);
    expect(buildView(cave, "p1").projectiles).toHaveLength(0);
  });

  it("@spec:AC-246 Arco e Pistola com velocidade e largura novas; limites para qualquer arma", () => {
    const shop = (id: string) => SHOP_ITEMS.find((item) => item.id === id)!.weapon;
    expect(shop("arco")).toMatchObject({ projectile_speed: 8, projectileWidth: 0.5 });
    expect(shop("pistola")).toMatchObject({ projectile_speed: 14, projectileWidth: 0.35 });
    expect(projectileWidthOf(rangedWeapon())).toBe(PROJECTILE_DEFAULT_WIDTH);
    expect(projectileWidthOf(rangedWeapon({ projectileWidth: 5 }))).toBe(1);
    expect(projectileWidthOf(rangedWeapon({ projectileWidth: 0 }))).toBe(0.2);

    // Velocidade de arma da IA acima do limite anda a 16 células/s.
    const { cave } = armed({ projectile_speed: 30 });
    attack(cave, "p1", 1000, 0);
    stepProjectiles(cave, 1400);
    expect(cave.projectiles[0].position.x).toBeCloseTo(3 + 1 + 16 * 0.4, 0);

    // A largura vai na view, para a tela desenhar.
    const bought = openField();
    bought.p1.points = 20;
    expect(buyItem(bought.cave, "p1", "arco")).toBe("bought");
    attack(bought.cave, "p1", 1000, 0);
    expect(buildView(bought.cave, "p1").projectiles[0].width).toBe(0.5);
  });
});
