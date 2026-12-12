import { createCave, spawnPlayer } from "@/app/game/cave";
import { stepFlags } from "@/app/game/ctf";
import { setCell } from "@/app/game/grid";
import { generateMap } from "@/app/game/map";
import { NOTICE_INFO } from "@/app/lib/notice-info";
import type { Cave, CavePlayer } from "@/app/types/cave";
import { place } from "@/test-utils/cave-fixture";

// Partida num mapa de verdade (com as casas), um jogador de cada time.
function match(capturesToWin = 3) {
  const cave = createCave(generateMap(42), capturesToWin);
  const red = spawnPlayer(cave, "p1", "merlin", "vermelho");
  const blue = spawnPlayer(cave, "p2", "morgana", "azul");
  return { cave, red, blue };
}

const houseOf = (cave: Cave, player: CavePlayer) => cave.houses.find((house) => house.team === player.team)!;

// O vermelho entra na própria casa com a bandeira azul na mão.
function redScores(cave: Cave, red: CavePlayer) {
  cave.flagStates.azul = { status: "carried", carrierId: red.id };
  red.carrying = "azul";
  place(red, houseOf(cave, red).x + 1, houseOf(cave, red).y + 1);
  stepFlags(cave, 1000);
}

const isAtBase = (cave: Cave, player: CavePlayer) => {
  const flag = cave.map.flags[player.team];
  return Math.abs(player.position.x - flag.x) <= 2 && Math.abs(player.position.y - flag.y) <= 2;
};

const indexesOf = (cave: Cave, char: string, count: number) =>
  cave.map.cells.flatMap((cell, index) => (cell === char ? [index] : [])).slice(0, count);

describe("be57 — reinício ao pontuar", () => {
  it("@spec:AC-539 os blocos minerados voltam inteiros e as construções ficam como estavam", () => {
    const { cave, red } = match();
    const start = [...cave.map.cells];
    const mined = [...indexesOf(cave, "#", 2), ...indexesOf(cave, "D", 2), ...indexesOf(cave, "i", 1), ...indexesOf(cave, "m", 1)];
    expect(mined).toHaveLength(6);
    for (const index of mined) setCell(cave.map, index, ".");
    const cracked = indexesOf(cave, "#", 1)[0];
    cave.wallDamage.set(cracked, 1);
    // Construção num buraco cavado: o bloco não volta embaixo dela.
    const built = mined[0];
    cave.structures.set(built, { type: "parede_casa", team: "vermelho", health: 1, ownerId: red.id });
    const structures = cave.structures.size;

    redScores(cave, red);

    expect(cave.map.cells.filter((_, index) => index !== built)).toEqual(start.filter((_, index) => index !== built));
    expect(cave.map.cells[built]).toBe(".");
    expect(cave.wallDamage.size).toBe(0);
    expect(cave.structures.size).toBe(structures);
    expect(cave.structures.get(built)?.health).toBe(1);
  });

  it("@spec:AC-540 cada jogador vai para a base, o morto renascido, e nada o arrasta de lá", () => {
    const { cave, red, blue } = match();
    const dead = spawnPlayer(cave, "p3", "nimue", "azul");
    place(blue, 80, 30);
    blue.floor = 1;
    blue.points = 7;
    blue.health = 40;
    blue.dashing = { step: { x: 1, y: 0 }, weapon: red.slots[0]?.weapon as never, cellsLeft: 3, stepMs: 50, nextStepAt: 1050, until: 1200, hits: {} };
    blue.knockback = { step: { x: 1, y: 0 }, cellsLeft: 2, stepMs: 50, nextStepAt: 1050, order: 0 };
    place(dead, 81, 30);
    dead.health = 0;
    dead.dead = { cause: { how: "c4" }, until: 999_999 };
    cave.projectiles.push({ id: 1 } as never);

    redScores(cave, red);

    for (const player of [red, blue, dead]) {
      expect(isAtBase(cave, player)).toBe(true);
      expect(player.exact).toEqual(player.position);
      expect(player.floor).toBe(0);
    }
    expect(dead.dead).toBeUndefined();
    expect(dead.health).toBeGreaterThan(0);
    expect(blue).toMatchObject({ points: 7, health: 40 });
    expect(blue.dashing).toBeUndefined();
    expect(blue.knockback).toBeUndefined();
    expect(cave.projectiles).toEqual([]);
  });

  it("@spec:AC-541 o ponto fica no placar e a outra bandeira volta para casa sem dar ponto", () => {
    const { cave, red, blue } = match();
    cave.flagStates.vermelho = { status: "carried", carrierId: blue.id };
    blue.carrying = "vermelho";
    place(blue, 80, 30);

    redScores(cave, red);
    stepFlags(cave, 1050);

    expect(cave.score).toEqual({ vermelho: 1, azul: 0 });
    expect(cave.flagStates).toEqual({ vermelho: { status: "base" }, azul: { status: "base" } });
    expect(red.carrying).toBeUndefined();
    expect(blue.carrying).toBeUndefined();
  });

  it("@spec:AC-542 o ponto que encerra a partida não mexe no mapa nem nos jogadores", () => {
    const { cave, red, blue } = match(1);
    const mined = indexesOf(cave, "#", 1)[0];
    setCell(cave.map, mined, ".");
    place(blue, 80, 30);

    redScores(cave, red);

    expect(cave.winner?.team).toBe("vermelho");
    expect(cave.map.cells[mined]).toBe(".");
    expect(blue.position).toEqual({ x: 80, y: 30 });
  });

  it("@spec:AC-543 os avisos do ponto dizem que todos voltaram e os blocos também", () => {
    for (const code of ["FLAG_SCORED", "FLAG_CAPTURED"] as const) {
      expect(NOTICE_INFO[code].message).toMatch(/voltaram para as bases/);
      expect(NOTICE_INFO[code].message).toMatch(/blocos minerados/);
    }
  });
});
