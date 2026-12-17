import { createCave, spawnPlayer } from "@/app/game/cave";
import { stepFlags } from "@/app/game/ctf";
import { damagePlayer } from "@/app/game/health";
import { generateMap } from "@/app/game/map";
import { stepProjectiles } from "@/app/game/projectile";
import { reportPing, rosterView } from "@/app/game/roster";
import { stepTurrets } from "@/app/game/turret";
import { newTurret } from "@/app/game/turret-catalog";
import { buildView } from "@/app/game/vision";
import type { Cave, CaveMap, CavePlayer, CellChar } from "@/app/types/cave";
import { caveWithoutHouses, place } from "@/test-utils/cave-fixture";

const WEAPON = { how: "weapon", weapon: "Espada" } as const;

// Partida num mapa de verdade: dois vermelhos e um azul.
function match() {
  const cave = createCave(generateMap(42), 3);
  const red = spawnPlayer(cave, "p1", "merlin", "vermelho");
  const ally = spawnPlayer(cave, "p3", "artur", "vermelho");
  const blue = spawnPlayer(cave, "p2", "morgana", "azul");
  return { cave, red, ally, blue };
}

function captureWith(cave: Cave, player: CavePlayer, now: number) {
  cave.flagStates.azul = { status: "carried", carrierId: player.id };
  player.carrying = "azul";
  const house = cave.houses.find((candidate) => candidate.team === player.team)!;
  place(player, house.x + 1, house.y + 1);
  stepFlags(cave, now);
}

// Mapa aberto com borda de rocha, para a torreta atirar em linha reta.
function openMap(): CaveMap {
  const width = 30;
  const height = 15;
  const cells: CellChar[] = [];
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) cells.push(x === 0 || y === 0 || x === width - 1 || y === height - 1 ? "X" : ".");
  cells[7 * width + 5] = "r";
  cells[2 * width + 24] = "b";
  return { width, height, cells, flags: { vermelho: { x: 5, y: 7 }, azul: { x: 24, y: 2 } } };
}

describe("be44 — tabela de jogadores", () => {
  it("@spec:AC-446 abate conta para quem abateu, morte para quem morreu; aliado e mina não contam abate", () => {
    const { cave, red, ally, blue } = match();
    expect(damagePlayer(cave, red, blue, Infinity, WEAPON)).toBe("died");
    expect(red.kills).toBe(1);
    expect(blue.deaths).toBe(1);

    // Golpe em aliado não tira vida nem conta abate.
    damagePlayer(cave, red, ally, Infinity, WEAPON);
    expect(red.kills).toBe(1);
    expect(ally.deaths).toBeUndefined();

    // Mina (sem atacante): só a morte conta.
    damagePlayer(cave, undefined, red, Infinity, { how: "mine" });
    expect(red.deaths).toBe(1);
    expect(blue.kills).toBeUndefined();
  });

  it("@spec:AC-446 o abate da torreta conta para o dono dela", () => {
    const cave = caveWithoutHouses(openMap());
    const red = spawnPlayer(cave, "red", "merlin", "vermelho");
    const blue = spawnPlayer(cave, "blue", "morgana", "azul");
    place(red, 3, 3);
    place(blue, 11, 7);
    cave.structures.set(7 * cave.map.width + 6, { type: "torreta", team: "vermelho", health: 200, ownerId: "red", turret: { ...newTurret("torreta", "vermelho"), angle: 0 } });
    blue.health = 1;
    stepTurrets(cave, 0, () => 0.5);
    stepTurrets(cave, 200, () => 0.5);
    stepProjectiles(cave, 2000);
    expect(blue.dead?.killer).toBe("merlin");
    expect(red.kills).toBe(1);
    expect(blue.deaths).toBe(1);
  });

  it("@spec:AC-446 a captura conta para quem levou a bandeira", () => {
    const { cave, red } = match();
    captureWith(cave, red, 1000);
    expect(red.captures).toBe(1);
  });

  it("@spec:AC-447 a view traz a tabela da sala: vermelho primeiro, mais capturas e abates em cima, com o ping informado", () => {
    const { cave, red, ally, blue } = match();
    captureWith(cave, ally, 1000);
    damagePlayer(cave, red, blue, Infinity, WEAPON);
    reportPing(red, 42.4);
    reportPing(blue, 99999); // fora do razoável: ignorado

    const roster = buildView(cave, "p2").roster;
    expect(roster).toEqual([
      { username: "artur", team: "vermelho", kills: 0, deaths: 0, captures: 1 },
      { username: "merlin", team: "vermelho", kills: 1, deaths: 0, captures: 0, ping: 42 },
      { username: "morgana", team: "azul", kills: 0, deaths: 1, captures: 0 },
    ]);
    expect(rosterView(cave)).toEqual(roster);
  });
});
