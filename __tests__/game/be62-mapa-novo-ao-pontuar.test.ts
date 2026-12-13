import { createCave, spawnPlayer } from "@/app/game/cave";
import { setCell } from "@/app/game/grid";
import { generateMap, MINER_COLUMNS } from "@/app/game/map";
import { resetRound } from "@/app/game/round-reset";
import { buildView } from "@/app/game/vision";
import { exploredFromRows } from "@/app/lib/explored";
import { createMapChunks } from "@/app/lib/map-chunks";
import type { Cave, CavePlayer, PlayerView } from "@/app/types/cave";
import { place } from "@/test-utils/cave-fixture";

// Partida num mapa de verdade, um jogador de cada time.
function match() {
  const cave = createCave(generateMap(42), 3);
  const red = spawnPlayer(cave, "p1", "merlin", "vermelho");
  const blue = spawnPlayer(cave, "p2", "morgana", "azul");
  return { cave, red, blue };
}

const cellsWith = (cave: Cave, char: string) => cave.map.cells.flatMap((cell, index) => (cell === char ? [index] : []));
const memoryOf = (cave: Cave, player: CavePlayer) => buildView(cave, player.id, 1000).memoryRows!;

describe("be62 — mapa novo ao pontuar", () => {
  it("@spec:AC-568 a memória de todos fica só com o que se enxerga da base", () => {
    const { cave, red, blue } = match();
    const enemy = cave.map.flags.azul;
    place(red, enemy.x + 1, enemy.y);
    expect(memoryOf(cave, red)[enemy.y][enemy.x]).toBe("b");
    place(blue, cave.map.flags.vermelho.x + 1, cave.map.flags.vermelho.y);
    memoryOf(cave, blue);

    resetRound(cave);

    for (const player of [red, blue]) {
      const view = buildView(cave, player.id, 2000);
      expect(view.memoryRows).toEqual(view.sightRows);
    }
    expect(memoryOf(cave, red)[enemy.y][enemy.x]).toBe(" ");
    // A tela sabe que o mapa foi refeito.
    expect(buildView(cave, red.id, 2000).mapResets).toBe(1);
  });

  it("@spec:AC-569 minério e mineradora são sorteados de novo, sem sobras, a cada ponto", () => {
    const { cave } = match();
    const first = { miner: { ...cave.map.miner! }, ore: cellsWith(cave, "i") };

    resetRound(cave);

    const second = { miner: { ...cave.map.miner! }, ore: cellsWith(cave, "i") };
    expect(second.ore).not.toEqual(first.ore);
    expect(second.miner).not.toEqual(first.miner);
    expect(second.miner.x).toBeGreaterThanOrEqual(MINER_COLUMNS.min);
    expect(second.miner.x).toBeLessThanOrEqual(MINER_COLUMNS.max);
    expect(cave.miner!.position).toEqual(second.miner);
    expect(cellsWith(cave, "M")).toHaveLength(4);
    for (const lamp of cave.map.lamps!) expect(cave.map.cells[lamp.y * cave.map.width + lamp.x]).toBe("S");
    expect(cave.map.cells).toEqual(cave.startCells.map((cell, index) => (cave.structures.has(index) ? "." : cell)));
    const { width } = cave.map;
    for (const index of second.ore) {
      const x = index % width;
      const mirrored = index - x + (width - 1 - x);
      // O ferro-velho e as minas (no meio) podem ter tirado o par.
      if (x < MINER_COLUMNS.min - 8) expect(cave.map.cells[mirrored]).toBe("i");
    }

    resetRound(cave);

    expect(cellsWith(cave, "i")).not.toEqual(second.ore);
  });

  it("@spec:AC-570 a mineradora ligada desliga no lugar novo, sem prêmio", () => {
    const { cave, red } = match();
    cave.miner!.battery = { team: "vermelho", ownerId: red.id, holderId: red.id, startedAt: 0, endsAt: 30_000 };
    cave.miner!.inside.set(red.id, 0);

    resetRound(cave);

    expect(cave.miner!.battery).toBeNull();
    expect(cave.miner!.inside.size).toBe(0);
    expect(red.industrial).toBe(0);
  });

  it("@spec:AC-571 itens, materiais, placar e construções continuam", () => {
    const { cave, red } = match();
    red.points = 7;
    red.industrial = 3;
    cave.score.vermelho = 1;
    const built = cellsWith(cave, "D")[0];
    setCell(cave.map, built, ".");
    cave.structures.set(built, { type: "parede_casa", team: "vermelho", health: 1, ownerId: red.id });
    cave.groundItems.push({ id: 1 } as never);
    cave.charges.push({ ownerId: red.id } as never);
    const kept = () => JSON.stringify([red.slots, red.backpack, [...cave.structures], cave.groundItems, cave.charges]);
    const before = kept();

    resetRound(cave);

    expect(kept()).toBe(before);
    expect(red).toMatchObject({ points: 7, industrial: 3 });
    expect(cave.score.vermelho).toBe(1);
    expect(cave.map.cells[built]).toBe(".");
  });

  it("@spec:AC-572 a tela limpa o desenho inteiro quando a rodada muda", () => {
    const cleared: number[][] = [];
    const ctx = new Proxy({} as Record<string, unknown>, {
      get: (target, key) => {
        if (key === "clearRect") return (...area: number[]) => cleared.push(area);
        return key in target ? target[key as string] : () => {};
      },
    });
    const chunks = createMapChunks(() => ({ ctx: ctx as never }));
    const view = { origin: { x: 0, y: 0 }, rows: [" "], cracks: [] } as unknown as PlayerView;
    const far = { x: 40, y: 30 };
    chunks.sync(view, exploredFromRows([...Array<string>(far.y).fill(""), `${" ".repeat(far.x)}.`]));
    cleared.length = 0;

    const dirty = chunks.sync({ ...view, mapResets: 1 }, exploredFromRows([]));

    expect(dirty.has("2,1")).toBe(true);
    // O pedaço inteiro é apagado (16 células de 16 px).
    expect(cleared).toContainEqual([0, 0, 256, 256]);
  });
});
