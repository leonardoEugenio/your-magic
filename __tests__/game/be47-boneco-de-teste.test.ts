import { attack, createCave, selectSlot, spawnPlayer } from "@/app/game/cave";
import { stepDashes } from "@/app/game/dash";
import { DUMMY_REVIVE_MS, dummySpot, realPlayers, stepDummies } from "@/app/game/dummy";
import { cellAt } from "@/app/game/grid";
import { generateMap } from "@/app/game/map";
import { inHouse } from "@/app/game/house";
import { flagView } from "@/app/game/ctf";
import { rosterView } from "@/app/game/roster";
import { SHOP_ITEMS } from "@/app/game/shop";
import { chooseTarget } from "@/app/game/turret";
import { buildView } from "@/app/game/vision";
import { createCaveSession } from "@/app/services/cave-session";
import type { Cave, CavePlayer, Position } from "@/app/types/cave";
import type { Team } from "@/app/types/room";
import type { Weapon } from "@/app/types/weapon";

const espada = (): Weapon => SHOP_ITEMS.find((item) => item.id === "espada")!.weapon;
const START = 10_000;

const dummyOf = (cave: Cave, houseTeam: Team) => cave.players.get(`espantalho-${houseTeam}`)!;

// Um jogador do time da casa, colado à esquerda do espantalho, com a Espada na mão, mirando nele.
function hitter(cave: Cave, id: string, team: Team, target: CavePlayer): { player: CavePlayer; angle: number } {
  const player = spawnPlayer(cave, id, id, team);
  const at: Position = { x: target.position.x - 1, y: target.position.y };
  cave.map.cells[at.y * cave.map.width + at.x] = ".";
  player.position = { ...at };
  player.exact = { ...at };
  const weapon = espada();
  player.slots[1] = { weapon, progress: weapon.price, ammo: 0 };
  selectSlot(cave, id, 1);
  return { player, angle: 0 };
}

describe("be47 — espantalho de teste ao lado da casa", () => {
  it("@spec:AC-473 cada casa tem um espantalho na lateral, com 100 de vida, fora do placar", () => {
    const cave = createCave(generateMap(42));
    for (const house of cave.houses) {
      const dummy = dummyOf(cave, house.team);
      const spot = dummySpot(house);
      expect(dummy.position).toEqual(spot);
      expect(dummy.team).not.toBe(house.team);
      expect(dummy.health).toBe(100);
      expect(inHouse(house, spot.x, spot.y)).toBe(false);
      expect(cellAt(cave.map, spot.x, spot.y)).toBe(".");
      // Colado na parede de cima, do lado de fora, no meio dela.
      expect(spot.y).toBe(house.y - 1);
      expect(spot.x).toBe(house.x + Math.floor(house.size / 2));
      expect(inHouse(house, spot.x, spot.y + 1)).toBe(true);
    }
    const real = spawnPlayer(cave, "p1", "merlin", "vermelho");
    expect(rosterView(cave).map((entry) => entry.username)).toEqual(["merlin"]);
    expect(realPlayers(cave)).toEqual([real]);
    cave.winner = { team: "vermelho", scorer: "merlin", at: START, position: { x: 1, y: 1 } };
    const match = flagView(cave, START, () => true, real.exact).match;
    expect(match && match.players).toEqual([{ username: "merlin", team: "vermelho" }]);

    // A sessão: só espantalhos não seguram a partida, e eles não recebem view.
    const session = createCaveSession({ seed: 42, now: () => START, generateWeapon: async () => espada() });
    session.enter("p1", "merlin", "vermelho");
    expect(session.playerIds()).toEqual(["p1"]);
    const before = session.viewFor("p1")!.round;
    session.leave("p1");
    session.enter("p1", "merlin", "vermelho");
    expect(session.viewFor("p1")!.round).toBe((before ?? 0) + 1);
  });

  it("@spec:AC-474 bater no espantalho tira a vida do golpe e conta um acerto; o outro time não o fere", () => {
    const cave = createCave(generateMap(42));
    const dummy = dummyOf(cave, "vermelho");
    const { player, angle } = hitter(cave, "p1", "vermelho", dummy);
    expect(attack(cave, "p1", START, angle)).toBe("swung");
    expect(dummy.health).toBe(72);
    expect(player.hitsLanded).toBe(1);
    expect(buildView(cave, "p1", START).hitsLanded).toBe(1);

    const other = createCave(generateMap(42));
    const redDummy = dummyOf(other, "vermelho");
    const raider = hitter(other, "p2", "azul", redDummy);
    attack(other, "p2", START, raider.angle);
    expect(redDummy.health).toBe(100);
    expect(raider.player.hitsLanded ?? 0).toBe(0);
  });

  it("@spec:AC-475 o espantalho morre, volta em 2 s com a vida cheia e não conta no placar", () => {
    const cave = createCave(generateMap(42));
    const dummy = dummyOf(cave, "vermelho");
    const { player, angle } = hitter(cave, "p1", "vermelho", dummy);
    dummy.health = 10;
    attack(cave, "p1", START, angle);
    expect(dummy.dead).toBeDefined();
    const until = dummy.dead!.until;
    expect(until - Date.now()).toBeLessThanOrEqual(DUMMY_REVIVE_MS);
    expect(DUMMY_REVIVE_MS).toBe(2000);
    expect(player.kills ?? 0).toBe(0);
    expect(dummy.deaths ?? 0).toBe(0);

    expect(stepDummies(cave, until - 1)).toBe(false);
    expect(dummy.dead).toBeDefined();
    expect(stepDummies(cave, until)).toBe(true);
    expect(dummy.dead).toBeUndefined();
    expect(dummy.health).toBe(100);
    expect(dummy.position).toEqual(dummy.dummy!.home);
  });

  it("@spec:AC-476 o dash fere o espantalho sem empurrá-lo, e a torreta não atira nele", () => {
    const cave = createCave(generateMap(42));
    const dummy = dummyOf(cave, "vermelho");
    const home = { ...dummy.position };
    const { player } = hitter(cave, "p1", "vermelho", dummy);
    // Dash para a direita, atravessando o espantalho (empurrão de 3 células na Espada).
    for (let x = player.position.x; x <= player.position.x + 5; x++) cave.map.cells[player.position.y * cave.map.width + x] = ".";
    attack(cave, "p1", START, 0, true);
    stepDashes(cave, START + 1000);
    expect(dummy.health).toBe(67);
    expect(dummy.position).toEqual(home);

    const stats = { range: 10 } as Parameters<typeof chooseTarget>[3];
    expect(chooseTarget(cave, home, "vermelho", stats)).toBeUndefined();
  });
});
