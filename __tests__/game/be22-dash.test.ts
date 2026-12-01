import { attack, move, selectSlot, spawnPlayer } from "@/app/game/cave";
import { dashSpeedOf, dashSteps, stepDashes } from "@/app/game/dash";
import { SHOP_ITEMS } from "@/app/game/shop";
import { buildView } from "@/app/game/vision";
import type { CavePlayer } from "@/app/types/cave";
import type { Weapon } from "@/app/types/weapon";
import { setCell, setup } from "@/test-utils/cave-fixture";

const espada = (): Weapon => SHOP_ITEMS.find((item) => item.id === "espada")!.weapon;
const START = 1000;

// Campo aberto dentro da borda (linhas 1 a 7, x 1 a 18), sem as casas; p1 em (3,3) com a arma no espaço 2.
function arena(weapon: Weapon = espada()) {
  const ctx = setup();
  ctx.cave.structures.clear();
  ctx.cave.houses = [];
  for (let y = 1; y <= 7; y++) for (let x = 1; x <= 18; x++) if (ctx.cave.map.cells[y * 20 + x] === "#") setCell(ctx.cave.map, x, y, ".");
  place(ctx.p1, 3, 3);
  ctx.p1.slots[1] = { weapon, progress: weapon.price, ammo: 0 };
  selectSlot(ctx.cave, "p1", 1);
  return ctx;
}

function place(player: CavePlayer, x: number, y: number) {
  player.position = { x, y };
  player.exact = { x, y };
}

function enemy(ctx: ReturnType<typeof arena>, id: string, x: number, y: number) {
  const player = spawnPlayer(ctx.cave, id, id, "azul");
  place(player, x, y);
  return player;
}

describe("be22 — dash com duração que fere o caminho todo", () => {
  it("@spec:AC-248 o boneco desliza na velocidade do dash, para na parede e não anda nem ataca durante o dash", () => {
    const ctx = arena();
    expect(attack(ctx.cave, "p1", START, 0)).toBe("swung");
    expect(ctx.p1.position).toEqual({ x: 3, y: 3 });
    // 5 células em 180 ms: uma a cada 36 ms. Na metade (90 ms), andou 2 de 5 (o meio, em células inteiras).
    stepDashes(ctx.cave, START + 90);
    expect(ctx.p1.position).toEqual({ x: 5, y: 3 });
    expect(move(ctx.cave, "p1", 0, 1, START + 95)).toBe("blocked");
    expect(attack(ctx.cave, "p1", START + 100, 0)).toBe("too-soon");
    stepDashes(ctx.cave, START + 180);
    expect(ctx.p1.position).toEqual({ x: 8, y: 3 });
    expect(ctx.p1.dashing).toBeUndefined();
    stepDashes(ctx.cave, START + 400);
    expect(ctx.p1.position).toEqual({ x: 8, y: 3 });

    // Parede a 2 células: para antes dela.
    const walled = arena();
    setCell(walled.cave.map, 5, 3, "X");
    attack(walled.cave, "p1", START, 0);
    stepDashes(walled.cave, START + 500);
    expect(walled.p1.position).toEqual({ x: 4, y: 3 });

    // Diagonal (8 direções): a mesma distância da reta, não 5 passos de √2 (4 passos ≈ 5,7 células), nos mesmos 180 ms.
    const diagonal = arena();
    place(diagonal.p1, 4, 1);
    attack(diagonal.cave, "p1", START, 45);
    stepDashes(diagonal.cave, START + 180);
    expect(diagonal.p1.position).toEqual({ x: 8, y: 5 });
    expect(diagonal.p1.dashing).toBeUndefined();
    expect(Math.abs(Math.hypot(4, 4) - 5)).toBeLessThan(Math.SQRT2 / 2 + 0.01);
  });

  it("@spec:AC-249 inimigos no começo e no fim do caminho, dentro da faixa, levam o dano; fora dela, não", () => {
    const ctx = arena();
    const first = enemy(ctx, "a", 4, 2); // ao lado da primeira célula do caminho
    const last = enemy(ctx, "b", 7, 4); // ao lado do fim do caminho
    const outside = enemy(ctx, "c", 5, 5); // a 2 células do caminho: fora da faixa de 3
    attack(ctx.cave, "p1", START, 0);
    stepDashes(ctx.cave, START + 500);
    expect(ctx.p1.position.x).toBe(8);
    expect(first.health).toBe(90);
    expect(last.health).toBe(90);
    expect(outside.health).toBe(100);
  });

  it("@spec:AC-250 cada inimigo leva o golpe uma vez por dash, salvo dashHitsPerEnemy", () => {
    const ctx = arena();
    const side = enemy(ctx, "a", 4, 4); // fica na faixa durante vários passos
    attack(ctx.cave, "p1", START, 0);
    stepDashes(ctx.cave, START + 500);
    expect(side.health).toBe(90);

    const twice = arena({ ...espada(), dashKnockback: 0, dashHitsPerEnemy: 2 });
    const target = enemy(twice, "a", 5, 4);
    attack(twice.cave, "p1", START, 0);
    stepDashes(twice.cave, START + 500);
    expect(target.health).toBe(80);
  });

  it("@spec:AC-251 o inimigo atingido é empurrado na direção do dash, parando na parede", () => {
    const ctx = arena({ ...espada(), dashKnockback: 2 });
    const target = enemy(ctx, "a", 4, 2);
    attack(ctx.cave, "p1", START, 0);
    expect(target.position).toEqual({ x: 6, y: 2 });

    const walled = arena({ ...espada(), dashKnockback: 3 });
    setCell(walled.cave.map, 6, 2, "X");
    const stuck = enemy(walled, "a", 4, 2);
    attack(walled.cave, "p1", START, 0);
    expect(stuck.position).toEqual({ x: 5, y: 2 });
  });

  it("@spec:AC-252 com dashPierce 2, o dash termina no segundo inimigo e o terceiro não leva dano", () => {
    const ctx = arena({ ...espada(), dash: 6, dashMs: 360, dashPierce: 2, dashKnockback: 0 });
    const a = enemy(ctx, "a", 4, 2);
    const b = enemy(ctx, "b", 6, 4);
    const c = enemy(ctx, "c", 8, 2);
    attack(ctx.cave, "p1", START, 0);
    stepDashes(ctx.cave, START + 1000);
    expect(a.health).toBe(90);
    expect(b.health).toBe(90);
    expect(c.health).toBe(100);
    expect(ctx.p1.position.x).toBeLessThan(8);
  });

  it("@spec:AC-253 outro dash antes do cooldown (contado do início) não sai; depois sai", () => {
    const ctx = arena();
    attack(ctx.cave, "p1", START, 0);
    stepDashes(ctx.cave, START + 200);
    expect(attack(ctx.cave, "p1", START + 399, 0)).toBe("too-soon");
    expect(attack(ctx.cave, "p1", START + 400, 0)).toBe("swung");
    expect(ctx.p1.dashes).toBe(2);
  });

  it("@spec:AC-254 a Espada: 5 células em 180 ms (4 passos na diagonal), dano 10, faixa 3, empurrão 1, atravessa 3, cooldown 400, efeito raio", () => {
    const weapon = espada();
    expect(weapon).toMatchObject({ dash: 5, dashMs: 180, playerDamage: 10, dashWidth: 3, dashKnockback: 1, dashPierce: 3, cooldown: 400, dashEffect: "raio" });
    expect(dashSpeedOf(weapon)).toBeCloseTo(27.8, 1);
    expect(dashSteps(weapon, { x: 1, y: 0 })).toBe(5);
    expect(dashSteps(weapon, { x: 1, y: 1 })).toBe(4);
    // O ponto de partida vai na view (a tela desenha o raio a partir dele).
    const ctx = arena();
    const watcher = spawnPlayer(ctx.cave, "p2", "aliado", "vermelho");
    place(watcher, 3, 5);
    attack(ctx.cave, "p1", START, 0);
    stepDashes(ctx.cave, START + 500);
    const seen = buildView(ctx.cave, "p2").players.find((p) => p.username === "merlin");
    expect(seen?.dashFrom).toEqual({ x: 3, y: 3 });
  });
});
