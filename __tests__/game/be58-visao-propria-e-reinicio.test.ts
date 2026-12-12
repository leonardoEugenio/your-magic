import { createCave, spawnPlayer, switchTeam } from "@/app/game/cave";
import { setCell } from "@/app/game/grid";
import { generateMap } from "@/app/game/map";
import { resetRound } from "@/app/game/round-reset";
import { buildView } from "@/app/game/vision";
import { cellKey, exploredFromRows } from "@/app/lib/explored";
import { createMapChunks } from "@/app/lib/map-chunks";
import type { Cave, CavePlayer, PlayerView } from "@/app/types/cave";
import { place } from "@/test-utils/cave-fixture";

// Partida num mapa de verdade, dois jogadores do mesmo time.
function match() {
  const cave = createCave(generateMap(42), 3);
  const one = spawnPlayer(cave, "p1", "merlin", "vermelho");
  const two = spawnPlayer(cave, "p2", "morgana", "vermelho");
  return { cave, one, two };
}

const remembered = (cave: Cave, player: CavePlayer, x: number, y: number) => buildView(cave, player.id, 1000).memoryRows![y][x];

// Leva o jogador até a base inimiga, onde o parceiro nunca esteve.
function visitEnemyBase(cave: Cave, player: CavePlayer) {
  const flag = cave.map.flags.azul;
  place(player, flag.x + 1, flag.y);
  return flag;
}

describe("be58 — visão própria e reinício", () => {
  it("@spec:AC-544 o que um parceiro vê continua desconhecido para o outro, e não acompanha quem troca de time", () => {
    const { cave, one, two } = match();
    buildView(cave, two.id, 1000);
    const flag = visitEnemyBase(cave, one);

    expect(remembered(cave, one, flag.x, flag.y)).toBe("b");
    expect(remembered(cave, two, flag.x, flag.y)).toBe(" ");

    switchTeam(cave, one.id, "azul");
    const home = cave.map.flags.vermelho;
    place(cave.players.get(one.id)!, flag.x + 1, flag.y);
    expect(remembered(cave, cave.players.get(one.id)!, home.x, home.y)).toBe(" ");
  });

  it("@spec:AC-545 a memória de quem viu o buraco mostra o bloco de volta depois do ponto, e nada a mais", () => {
    const { cave, one, two } = match();
    const flag = cave.map.flags.azul;
    // Um bloco cavado ao lado da base inimiga, visto só pelo primeiro jogador.
    const { width } = cave.map;
    const beside = cave.map.cells.findIndex((cell, i) => cell === "#" && Math.abs((i % width) - flag.x) <= 6 && Math.abs(Math.floor(i / width) - flag.y) <= 6);
    const x = beside % width;
    const y = Math.floor(beside / width);
    setCell(cave.map, beside, ".");
    place(one, x, y);
    expect(remembered(cave, one, x, y)).toBe(".");
    buildView(cave, two.id, 1000);

    resetRound(cave);

    expect(remembered(cave, one, x, y)).toBe("#");
    expect(remembered(cave, two, x, y)).toBe(" ");
  });

  it("@spec:AC-546 a tela repinta a célula lembrada que mudou fora da visão", () => {
    const painted: number[] = [];
    const ctx = new Proxy({} as Record<string, unknown>, {
      get: (target, key) => (key in target ? target[key as string] : () => painted.push(1)),
    });
    const chunks = createMapChunks(() => ({ ctx: ctx as never }));
    const view = { origin: { x: 0, y: 0 }, rows: [" "], cracks: [] } as unknown as PlayerView;
    const far = { x: 40, y: 30 };
    chunks.sync(view, exploredFromRows([...Array<string>(far.y).fill(""), `${" ".repeat(far.x)}.`]));
    painted.length = 0;

    const changed = exploredFromRows([...Array<string>(far.y).fill(""), `${" ".repeat(far.x)}#`]);
    expect(changed.get(cellKey(far.x, far.y))).toBe("#");
    expect(chunks.sync(view, changed).size).toBeGreaterThan(0);
    expect(painted.length).toBeGreaterThan(0);
  });
});
