import { createCave, spawnPlayer } from "@/app/game/cave";
import { flagView, stepFlags } from "@/app/game/ctf";
import { generateMap } from "@/app/game/map";
import type { Cave, CavePlayer } from "@/app/types/cave";
import type { Team } from "@/app/types/room";
import { place } from "@/test-utils/cave-fixture";

const enemyOf = (team: Team): Team => (team === "vermelho" ? "azul" : "vermelho");

// Partida num mapa de verdade (com as casas), um jogador de cada time.
function match(capturesToWin: number) {
  const cave = createCave(generateMap(42), capturesToWin);
  const red = spawnPlayer(cave, "p1", "merlin", "vermelho");
  const blue = spawnPlayer(cave, "p2", "morgana", "azul");
  return { cave, red, blue };
}

// O jogador pega a bandeira inimiga e entra no cômodo da própria casa.
function captureWith(cave: Cave, player: CavePlayer, now: number) {
  const enemy = enemyOf(player.team);
  cave.flagStates[enemy] = { status: "carried", carrierId: player.id };
  player.carrying = enemy;
  const house = cave.houses.find((candidate) => candidate.team === player.team)!;
  place(player, house.x + 1, house.y + 1);
  return stepFlags(cave, now);
}

describe("be42 — bandeiras para vencer", () => {
  it("@spec:AC-422 captura antes da meta vale um ponto, a bandeira volta e a partida segue", () => {
    const { cave, red } = match(3);
    cave.notices.length = 0;

    expect(captureWith(cave, red, 1000)).toBe(true);

    expect(cave.score).toEqual({ vermelho: 1, azul: 0 });
    expect(cave.flagStates.azul).toEqual({ status: "base" });
    expect(red.carrying).toBeUndefined();
    expect(cave.winner).toBeUndefined();
    expect(cave.notices).toEqual([
      { code: "FLAG_SCORED", team: "vermelho" },
      { code: "FLAG_CAPTURED", team: "azul" },
    ]);
  });

  it("@spec:AC-423 a captura que alcança a meta encerra a partida com a vitória do time", () => {
    const { cave, red, blue } = match(3);
    captureWith(cave, red, 1000);
    captureWith(cave, blue, 2000);
    captureWith(cave, red, 3000);
    expect(cave.winner).toBeUndefined();

    captureWith(cave, red, 4000);

    expect(cave.score).toEqual({ vermelho: 3, azul: 1 });
    expect(cave.winner).toMatchObject({ team: "vermelho", scorer: "merlin", at: 4000 });
  });

  it("@spec:AC-423 numa sala com meta de 1 bandeira a primeira captura já encerra a partida", () => {
    const { cave, blue } = match(1);
    captureWith(cave, blue, 1000);
    expect(cave.winner).toMatchObject({ team: "azul", scorer: "morgana" });
  });

  it("@spec:AC-424 a visão de cada jogador traz o placar e a meta, começando em 0 × 0", () => {
    const { cave, red } = match(5);
    const view = () => flagView(cave, 1000, () => true, red.exact);
    expect(view().score).toEqual({ vermelho: 0, azul: 0, target: 5 });

    captureWith(cave, red, 1000);
    expect(view().score).toEqual({ vermelho: 1, azul: 0, target: 5 });
  });
});
