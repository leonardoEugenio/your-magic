import { spawnPlayer } from "@/app/game/cave";
import { clearOldExplosions, EXPLOSION_MS } from "@/app/game/charge";
import { fire, stepProjectiles } from "@/app/game/projectile";
import { buyItem } from "@/app/game/shop";
import { buildView } from "@/app/game/vision";
import { type Cave, type CavePlayer, type Position, type Projectile, VIEW_HEIGHT, VIEW_WIDTH } from "@/app/types/cave";
import { setCell, setup } from "@/test-utils/cave-fixture";

// O atirador (p1) fica em (2,6); a janela dele começa em (2 - 10, 6 - 9).
const SHOOTER = { x: 2, y: 6 };
const ORIGIN = { x: SHOOTER.x - Math.floor(VIEW_WIDTH / 2), y: SHOOTER.y - Math.floor(VIEW_HEIGHT / 2) };
const inView = ({ x, y }: Position): Position => ({ x: x - ORIGIN.x, y: y - ORIGIN.y });
const byPosition = (a: Position, b: Position) => a.y - b.y || a.x - b.x;

// Caverna larga (linhas 3 a 7 livres) para a luz chegar sem parede no caminho.
function arena() {
  const ctx = setup();
  for (let y = 3; y <= 7; y++) for (let x = 1; x <= 18; x++) setCell(ctx.cave.map, x, y, ".");
  return place(ctx);
}

// Corredor reto na linha 6, com paredes dos lados (AC-185).
function corridor() {
  const ctx = setup();
  for (let x = 1; x <= 18; x++) setCell(ctx.cave.map, x, 6, ".");
  for (let x = 1; x <= 18; x++) for (const y of [5, 7]) setCell(ctx.cave.map, x, y, "#");
  return place(ctx);
}

function place({ cave, p1 }: { cave: Cave; p1: CavePlayer }) {
  p1.position = { ...SHOOTER };
  p1.exact = { ...SHOOTER };
  p1.points = 14;
  expect(buyItem(cave, "p1", "pistola")).toBe("bought");
  return { cave, p1 };
}

function enemyAt(cave: Cave, x: number): CavePlayer {
  const enemy = spawnPlayer(cave, "p2", "bob", "azul");
  enemy.position = { x, y: SHOOTER.y };
  enemy.exact = { x, y: SHOOTER.y };
  return enemy;
}

// Solta uma bala já em voo em `position`, que saiu de `from`, indo para a direita.
function bulletAt(cave: Cave, p1: CavePlayer, position: Position, from: Position): void {
  const projectile: Projectile = {
    id: 1,
    ownerId: p1.id,
    position,
    from,
    direction: "right",
    angle: 0,
    remaining: 5,
    stepMs: 100,
    nextStepAt: 100_000,
    weaponType: "projetil",
    weapon: p1.slots[1]!.weapon,
  };
  cave.projectiles.push(projectile);
}

describe("be17 — luz do tiro e da explosão na view", () => {
  it("@spec:AC-185 a luz da bala revela o inimigo escondido na sombra e lista as células acesas", () => {
    const { cave, p1 } = corridor();
    enemyAt(cave, 12); // 10 células do atirador: fora do raio de visão

    const dark = buildView(cave, "p1");
    expect(dark.players.map((p) => p.username)).toEqual(["bob"]);
    expect(dark.lit).toEqual([]);

    bulletAt(cave, p1, { x: 11, y: 6 }, { x: 5, y: 6 }); // passa a 1 célula do inimigo
    const view = buildView(cave, "p1");

    expect(view.players.map((p) => p.username)).toEqual(["bob"]);
    expect(view.players[0]).toMatchObject(inView({ x: 12, y: 6 }));
    for (const x of [10, 11, 12]) {
      const { x: col, y: row } = inView({ x, y: 6 });
      expect(view.rows[row][col]).toBe(".");
      expect(view.lit).toContainEqual({ x: col, y: row });
    }
  });

  it("@spec:AC-186 atrás de uma parede inteira a luz não revela o inimigo nem as células", () => {
    const { cave, p1 } = arena();
    for (let y = 1; y <= 7; y++) setCell(cave.map, 5, y, "#"); // parede inteira entre o observador e a bala
    enemyAt(cave, 11);
    // A bala é de um aliado do outro lado da parede: o próprio tiro do
    // observador sempre aparece para ele (AC-210), então não serve aqui.
    const shooter = spawnPlayer(cave, "p3", "aliado", "vermelho");
    shooter.position = { x: 8, y: 6 };
    shooter.exact = { x: 8, y: 6 };
    shooter.slots[1] = p1.slots[1];
    bulletAt(cave, shooter, { x: 10, y: 6 }, { x: 8, y: 6 });

    const view = buildView(cave, "p1");

    expect(view.players).toEqual([]);
    expect(view.lit).toEqual([]);
    const { x: col, y: row } = inView({ x: 10, y: 6 });
    expect(view.rows[row][col]).toBe(" ");
    expect(view.projectiles).toEqual([]);
  });

  it("@spec:AC-187 a luz é o 3×3 da bala mais o rastro de 3 células e some quando a bala some", () => {
    const { cave, p1 } = arena();
    bulletAt(cave, p1, { x: 10, y: 6 }, { x: 5, y: 6 });

    const around: Position[] = [];
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) around.push({ x: 10 + dx, y: 6 + dy });
    const trail = [{ x: 8, y: 6 }, { x: 7, y: 6 }];
    const expected = [...around, ...trail].map(inView).sort(byPosition);
    expect(buildView(cave, "p1").lit?.slice().sort(byPosition)).toEqual(expected);

    // O rastro não passa de onde o tiro saiu: andou 1 célula, só 1 de rastro.
    cave.projectiles = [];
    bulletAt(cave, p1, { x: 9, y: 6 }, { x: 8, y: 6 });
    const fresh = [...Array.from({ length: 9 }, (_, i) => ({ x: 8 + (i % 3), y: 5 + Math.floor(i / 3) }))].map(inView).sort(byPosition);
    expect(buildView(cave, "p1").lit?.slice().sort(byPosition)).toEqual(fresh);
  });

  it("@spec:AC-187 quando a bala para, as células voltam a ficar escuras na view seguinte", () => {
    const { cave, p1 } = arena();
    expect(fire(cave, p1, 1000)).toBe("shot");
    expect(cave.projectiles).toHaveLength(1);
    expect(buildView(cave, "p1").lit?.length).toBeGreaterThan(0);

    stepProjectiles(cave, 100_000); // voa até o fim do alcance e some

    expect(cave.projectiles).toEqual([]);
    expect(buildView(cave, "p1").lit).toEqual([]);
  });

  it("@spec:AC-204 a explosão ilumina o raio mais 1, mostra quem está nele e escurece 600 ms depois", () => {
    const { cave } = arena();
    const enemy = enemyAt(cave, 12); // 1 bloco do C4, a 10 células do observador
    const center = { x: 11, y: 6 }; // 9 células do observador, com linha de visão
    cave.explosions.push({ id: 1, position: center, radius: 2, at: 1000 });

    const view = buildView(cave, "p1");

    expect(view.explosions).toEqual([{ id: 1, ...inView(center), radius: 2 }]);
    expect(view.players.map((p) => p.username)).toEqual([enemy.username]);
    const lit = view.lit ?? [];
    expect(lit).toContainEqual(inView(center));
    expect(lit).toContainEqual(inView({ x: 12, y: 6 }));
    expect(lit).toContainEqual(inView({ x: 11, y: 3 })); // raio 2 + 1 = 3 células do centro
    expect(lit).not.toContainEqual(inView({ x: 7, y: 6 })); // 4 células do centro: fica na sombra da luz
    for (const cell of lit) {
      const reach = Math.max(Math.abs(cell.x + ORIGIN.x - center.x), Math.abs(cell.y + ORIGIN.y - center.y));
      expect(reach).toBeLessThanOrEqual(3);
    }

    // 600 ms depois a explosão sai da caverna e as células voltam a ficar escuras.
    expect(clearOldExplosions(cave, 1000 + EXPLOSION_MS - 1)).toBe(false);
    expect(clearOldExplosions(cave, 1000 + EXPLOSION_MS)).toBe(true);
    const later = buildView(cave, "p1");
    expect(later.lit).toEqual([]);
    expect(later.explosions).toEqual([]);
    expect(later.players.map((p) => p.username)).toEqual(["bob"]);
  });
});
