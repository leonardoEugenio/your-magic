import { attack, move, selectSlot, spawnPlayer } from "@/app/game/cave";
import { detonate } from "@/app/game/charge";
import { stepDashes } from "@/app/game/dash";
import { stepKnockbacks } from "@/app/game/knockback";
import { SHOP_ITEMS } from "@/app/game/shop";
import type { CavePlayer } from "@/app/types/cave";
import type { Team } from "@/app/types/room";
import type { Weapon } from "@/app/types/weapon";
import { place, setCell, setup } from "@/test-utils/cave-fixture";

const item = (id: string): Weapon => SHOP_ITEMS.find((entry) => entry.id === id)!.weapon;
const START = 1000;

// Campo aberto (linhas 1 a 7, x 1 a 18), sem casas. O dono do C4 (p1) fica
// longe, em (2,2), e o C4 em (8,4), raio 2.
function arena() {
  const ctx = setup();
  ctx.cave.structures.clear();
  ctx.cave.houses = [];
  for (let y = 1; y <= 7; y++) for (let x = 1; x <= 18; x++) setCell(ctx.cave.map, x, y, ".");
  place(ctx.p1, 2, 2);
  ctx.cave.charges.push({ id: 1, ownerId: "p1", position: { x: 8, y: 4 }, weapon: item("c4") });
  return ctx;
}

function join(ctx: ReturnType<typeof arena>, id: string, x: number, y: number, team: Team = "azul"): CavePlayer {
  const player = spawnPlayer(ctx.cave, id, id, team);
  place(player, x, y);
  return player;
}

function armWithSword(ctx: ReturnType<typeof arena>, player: CavePlayer) {
  const sword = item("espada");
  player.slots[1] = { weapon: sword, progress: sword.price, ammo: 0 };
  selectSlot(ctx.cave, player.id, 1);
}

describe("be30 — empurrão da explosão célula a célula", () => {
  it("@spec:AC-310 o inimigo a 2 blocos anda 1 célula a cada 60 ms e chega a 3 células em 180 ms", () => {
    const ctx = arena();
    const enemy = join(ctx, "p2", 10, 4);
    detonate(ctx.cave, "p1", START);
    expect(enemy.health).toBe(20);
    expect(enemy.position).toEqual({ x: 10, y: 4 });

    stepKnockbacks(ctx.cave, START + 59);
    expect(enemy.position).toEqual({ x: 10, y: 4 });
    stepKnockbacks(ctx.cave, START + 60);
    expect(enemy.position).toEqual({ x: 11, y: 4 });
    stepKnockbacks(ctx.cave, START + 120);
    expect(enemy.position).toEqual({ x: 12, y: 4 });
    stepKnockbacks(ctx.cave, START + 180);
    expect(enemy.position).toEqual({ x: 13, y: 4 });
    expect(enemy.exact).toEqual({ x: 13, y: 4 });
    expect(enemy.knockback).toBeUndefined();

    stepKnockbacks(ctx.cave, START + 1000);
    expect(enemy.position).toEqual({ x: 13, y: 4 });
  });

  it("@spec:AC-311 durante o empurrão o jogador não anda nem ataca; depois volta a andar e atacar", () => {
    const ctx = arena();
    const enemy = join(ctx, "p2", 10, 4);
    armWithSword(ctx, enemy);
    detonate(ctx.cave, "p1", START);
    stepKnockbacks(ctx.cave, START + 60);

    expect(move(ctx.cave, "p2", 0, 1, START + 70)).toBe("blocked");
    expect(attack(ctx.cave, "p2", START + 70, 90)).toBe("too-soon");
    expect(enemy.dashing).toBeUndefined();
    expect(enemy.position).toEqual({ x: 11, y: 4 });

    stepKnockbacks(ctx.cave, START + 180);
    expect(enemy.position).toEqual({ x: 13, y: 4 });
    expect(move(ctx.cave, "p2", 0, 1, START + 200)).toBe("moved");
    expect(attack(ctx.cave, "p2", START + 300, 90)).not.toBe("too-soon");
  });

  it("@spec:AC-312 com parede a 1 célula atrás, anda só 1 célula, para e recupera o controle", () => {
    const ctx = arena();
    setCell(ctx.cave.map, 12, 4, "#");
    const enemy = join(ctx, "p2", 10, 4);
    detonate(ctx.cave, "p1", START);
    stepKnockbacks(ctx.cave, START + 60);
    expect(enemy.position).toEqual({ x: 11, y: 4 });
    stepKnockbacks(ctx.cave, START + 120);
    expect(enemy.position).toEqual({ x: 11, y: 4 });
    expect(enemy.knockback).toBeUndefined();
    expect(move(ctx.cave, "p2", 0, 1, START + 130)).toBe("moved");
  });

  it("@spec:AC-313 o empurrão não conta como dash: nem contador nem ponto de partida do raio mudam", () => {
    const ctx = arena();
    const enemy = join(ctx, "p2", 10, 4);
    const { dashes, dashFrom } = enemy;
    detonate(ctx.cave, "p1", START);
    for (let at = START; at <= START + 180; at += 60) {
      stepKnockbacks(ctx.cave, at);
      expect(enemy.dashes).toBe(dashes);
      expect(enemy.dashFrom).toEqual(dashFrom);
    }
    expect(enemy.position).toEqual({ x: 13, y: 4 });
  });

  it("@spec:AC-314 a explosão no meio de um dash corta o dash e o boneco é jogado para longe do C4", () => {
    const ctx = arena();
    const enemy = join(ctx, "p2", 10, 4);
    armWithSword(ctx, enemy);
    // Dash para a esquerda (rumo ao C4); a explosão vem antes do primeiro passo.
    expect(attack(ctx.cave, "p2", START, 180)).toBe("swung");
    expect(enemy.dashing).toBeDefined();
    detonate(ctx.cave, "p1", START);
    expect(enemy.dashing).toBeUndefined();
    expect(enemy.knockback).toBeDefined();

    for (let at = START; at <= START + 500; at += 10) {
      stepDashes(ctx.cave, at);
      stepKnockbacks(ctx.cave, at);
    }
    expect(enemy.position).toEqual({ x: 13, y: 4 });
  });

  it("@spec:AC-315 dois jogadores alinhados com o C4 são empurrados as 3 células, sem um travar o outro", () => {
    const ctx = arena();
    // Aliados do dono não perdem vida, só são empurrados.
    const near = join(ctx, "p2", 9, 4, "vermelho");
    const far = join(ctx, "p3", 10, 4, "vermelho");
    detonate(ctx.cave, "p1", START);
    stepKnockbacks(ctx.cave, START + 60);
    expect(far.position).toEqual({ x: 11, y: 4 });
    expect(near.position).toEqual({ x: 10, y: 4 });
    stepKnockbacks(ctx.cave, START + 1000);
    expect(far.position).toEqual({ x: 13, y: 4 });
    expect(near.position).toEqual({ x: 12, y: 4 });
  });
});
