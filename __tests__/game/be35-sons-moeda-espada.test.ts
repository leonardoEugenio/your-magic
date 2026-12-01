import { attack } from "@/app/game/cave";
import { buyItem } from "@/app/game/shop";
import { drainSounds, soundsHeardBy } from "@/app/game/sound";
import type { Cave } from "@/app/types/cave";
import { setCell, setup } from "@/test-utils/cave-fixture";

const keys = (cave: Cave) => (cave.sounds ?? []).map((sound) => sound.key);

// Jogador em (6,3) virado para a direita, com corredor livre na frente.
function corredor() {
  const ctx = setup();
  ctx.p1.position = { x: 6, y: 3 };
  ctx.p1.facing = "right";
  for (let x = 7; x < 10; x++) setCell(ctx.cave.map, x, 3, ".");
  return ctx;
}

describe("be35 — moeda na compra", () => {
  it("@spec:AC-344 comprar com sucesso registra moeda-compra na posição de quem comprou, só para ele; recusada não registra", () => {
    const { cave, p1 } = corredor();
    p1.points = 8;
    expect(buyItem(cave, "p1", "espada")).toBe("bought");
    const eventos = drainSounds(cave);
    expect(eventos).toEqual([expect.objectContaining({ key: "moeda-compra", position: p1.exact, listenerId: "p1" })]);
    expect(soundsHeardBy(eventos, p1.exact, "p1").map((s) => s.key)).toEqual(["moeda-compra"]);
    expect(soundsHeardBy(eventos, p1.exact, "p2")).toEqual([]);

    p1.points = 0;
    expect(buyItem(cave, "p1", "picareta")).toBe("no-matter");
    p1.points = 50;
    p1.slots.fill(p1.slots[0]);
    p1.backpack.fill(p1.slots[0]); // barra e mochila cheias
    expect(buyItem(cave, "p1", "picareta")).toBe("no-slot");
    expect(keys(cave)).toEqual([]);
  });
});

describe("be35 — espada cortando o ar", () => {
  it("@spec:AC-345 o golpe normal da Espada registra espada-corta-ar na posição de quem golpeou; o dash não", () => {
    const { cave, p1 } = corredor();
    p1.points = 8;
    buyItem(cave, "p1", "espada");
    drainSounds(cave);

    expect(attack(cave, "p1", 10_000)).toBe("swung");
    expect(drainSounds(cave)).toEqual([expect.objectContaining({ key: "espada-corta-ar", position: p1.exact })]);

    attack(cave, "p1", 20_000, undefined, true); // dash: só o som de dash
    expect(keys(cave)).not.toContain("espada-corta-ar");
  });

  it("@spec:AC-345 o golpe normal do Machado também toca o corte", () => {
    const { cave, p1 } = corredor();
    p1.points = 12;
    buyItem(cave, "p1", "machado");
    drainSounds(cave);
    attack(cave, "p1", 10_000);
    expect(drainSounds(cave)).toEqual([expect.objectContaining({ key: "espada-corta-ar", position: p1.exact })]);
  });

  it("@spec:AC-345 o soco e a Picareta não tocam o corte", () => {
    const { cave, p1 } = corredor();
    attack(cave, "p1", 10_000); // soco (espaço 0)
    expect(keys(cave)).not.toContain("espada-corta-ar");

    p1.points = 6;
    buyItem(cave, "p1", "picareta");
    drainSounds(cave);
    attack(cave, "p1", 20_000);
    expect(keys(cave)).not.toContain("espada-corta-ar");
  });
});
