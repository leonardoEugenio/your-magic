import { createCave, spawnPlayer } from "@/app/game/cave";
import { BASE_BUILDINGS, buildingSpot, HEALING_STATION, repair } from "@/app/game/base-buildings";
import { damagePlayer } from "@/app/game/health";
import { generateMap } from "@/app/game/map";
import { stepCave } from "@/app/game/step-cave";
import { blocksBody, blocksSightAt, structureAt, terrainAt } from "@/app/game/structures";
import { buildView } from "@/app/game/vision";
import type { Cave, CavePlayer } from "@/app/types/cave";
import type { Team } from "@/app/types/room";
import { place } from "@/test-utils/cave-fixture";

// be61: a estação de cura nasce quebrada na casa, o time a conserta com F e ela cura quem está no cômodo.

const houseOf = (cave: Cave, team: Team) => cave.houses.find((house) => house.team === team)!;
const spotOf = (cave: Cave, team: Team) => buildingSpot(houseOf(cave, team), "estacao_cura");
const stationOf = (cave: Cave, team: Team) => cave.stations.find((station) => station.team === team)!;

// Partida nova com um jogador vermelho logo acima da estação.
function setup() {
  const cave = createCave(generateMap(7));
  const player = spawnPlayer(cave, "p1", "merlin", "vermelho");
  const spot = spotOf(cave, "vermelho");
  place(player, spot.x, spot.y - 1);
  return { cave, player, spot };
}

// Estação pronta e jogador ferido.
function hurtAtStation() {
  const { cave, player, spot } = setup();
  Object.assign(player, { points: 50, industrial: 20 });
  repair(cave, player);
  player.health = 50;
  return { cave, player, spot };
}

const tick = (cave: Cave, at: number) => stepCave(cave, () => at);

describe("be61 — estação de cura: conserto", () => {
  it("@spec:AC-561 nasce quebrada no canto de baixo do lado da porta de cada casa, bloqueando a passagem", () => {
    const { cave } = setup();
    for (const team of ["vermelho", "azul"] as const) {
      const flag = cave.map.flags[team];
      const { x, y } = spotOf(cave, team);
      const towardDoor = flag.x < cave.map.width / 2 ? 1 : -1;
      expect({ x, y }).toEqual({ x: flag.x + 2 * towardDoor, y: flag.y + 2 });
      expect(stationOf(cave, team)).toEqual({ team, at: { x, y }, built: false });
      expect(structureAt(cave, x, y)).toBeUndefined();
      // como a loja: barra o corpo dos dois times e o dash ou o tiro, sem tapar a visão
      expect(["vermelho", "azul"].map((side) => blocksBody(cave, x, y, side as Team))).toEqual([true, true]);
      expect(terrainAt(cave, x, y)).toBe("#");
      expect(blocksSightAt(cave, x, y)).toBe(false);
    }
  });

  it("@spec:AC-561 perto dela a view diz o que falta, e o F entrega até completar 50 materiais e 20 industriais", () => {
    const { cave, player, spot } = setup();
    expect(BASE_BUILDINGS.estacao_cura.name).toBe("a Estação de Cura");
    expect(buildView(cave, "p1").repairHint).toEqual({ building: "estacao_cura", missing: { materiais: 50, industrial: 20 }, at: spot });

    Object.assign(player, { points: 30, industrial: 5 });
    expect(repair(cave, player)).toBe(true);
    expect(player).toMatchObject({ points: 0, industrial: 0 });
    expect(stationOf(cave, "vermelho").built).toBe(false);
    expect(buildView(cave, "p1").repairHint?.missing).toEqual({ materiais: 20, industrial: 15 });

    Object.assign(player, { points: 100, industrial: 100 });
    expect(repair(cave, player)).toBe(true);
    expect(player).toMatchObject({ points: 80, industrial: 85 });
    expect(stationOf(cave, "vermelho").built).toBe(true);
    expect(stationOf(cave, "azul").built).toBe(false);
    expect(buildView(cave, "p1").repairHint).toBeUndefined();
    expect(repair(cave, player)).toBe(false);
  });

  it("@spec:AC-561 a view leva a estação, quebrada ou pronta, em coordenadas da view", () => {
    const { cave, player, spot } = setup();
    const stationInView = () => {
      const view = buildView(cave, "p1");
      return view.stations?.map((station) => ({ ...station, x: station.x + view.origin.x, y: station.y + view.origin.y }));
    };
    expect(stationInView()).toContainEqual({ ...spot, team: "vermelho", built: false });
    Object.assign(player, { points: 50, industrial: 20 });
    repair(cave, player);
    expect(stationInView()).toContainEqual({ ...spot, team: "vermelho", built: true });
  });
});

describe("be61 — estação de cura: cura", () => {
  it("@spec:AC-563 cura 5 a cada segundo, até o máximo", () => {
    const { cave, player } = hurtAtStation();
    expect(HEALING_STATION).toMatchObject({ amount: 5, everyMs: 1000 });
    tick(cave, 0);
    tick(cave, 999);
    expect(player.health).toBe(50);
    expect(tick(cave, 1000)).toBe(true);
    expect(player.health).toBe(55);
    expect(player.heals).toBe(1);
    tick(cave, 1500);
    expect(player.health).toBe(55);
    tick(cave, 2000);
    expect(player.health).toBe(60);

    player.health = 98;
    tick(cave, 3000);
    expect(player.health).toBe(100);
    expect(tick(cave, 4000)).toBe(false);
    expect(player.heals).toBe(3);
  });

  it.each<[string, (cave: Cave, player: CavePlayer) => void]>([
    ["estação quebrada", (cave) => void (stationOf(cave, "vermelho").built = false)],
    ["fora do cômodo", (cave, player) => place(player, spotOf(cave, "vermelho").x, spotOf(cave, "vermelho").y + 2)],
    ["no telhado", (_cave, player) => void (player.floor = 1)],
    ["morto", (_cave, player) => void (player.dead = { cause: { how: "mine" }, until: Number.MAX_SAFE_INTEGER })],
    ["inimigo na casa", (_cave, player) => void (player.team = "azul")],
  ])("@spec:AC-563 não cura: %s", (_case, change) => {
    const { cave, player } = hurtAtStation();
    change(cave, player);
    for (let at = 0; at <= 5000; at += 500) tick(cave, at);
    expect(player.health).toBe(50);
    expect(player.heals).toBeUndefined();
  });

  it("@spec:AC-564 levou dano: a cura para e só volta depois de 3 segundos sem dano", () => {
    const { cave, player } = hurtAtStation();
    const enemy = spawnPlayer(cave, "p2", "morgana", "azul");
    const hit = () => damagePlayer(cave, enemy, player, 10, { how: "weapon", weapon: "Soco" });
    tick(cave, 0);
    tick(cave, 1000);
    expect(player.health).toBe(55);

    hit();
    expect(player.health).toBe(45);
    // O tique seguinte ao golpe (1500) começa a contar os 3 segundos.
    for (const at of [1500, 2000, 3000, 4000, 4499]) tick(cave, at);
    expect(player.health).toBe(45);
    tick(cave, 4500); // Acabou a espera: o primeiro pulso vem 1 s depois.
    tick(cave, 5500);
    expect(player.health).toBe(50);

    // Novo dano no meio da espera recomeça a contagem.
    hit(); // 40
    tick(cave, 6000);
    hit(); // 30
    tick(cave, 8000); // Espera até 11 000.
    for (const at of [9000, 10_999]) tick(cave, at);
    expect(player.health).toBe(30);
    tick(cave, 11_000);
    tick(cave, 12_000);
    expect(player.health).toBe(35);
  });
});
