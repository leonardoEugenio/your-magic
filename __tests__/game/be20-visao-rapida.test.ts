import { blocksSight } from "@/app/game/blocks";
import { hasLineOfSight, visibleMapRows } from "@/app/game/line-of-sight";
import { buildView } from "@/app/game/vision";
import type { Cave, CellChar, Position } from "@/app/types/cave";
import { VIEW_HEIGHT, VIEW_WIDTH } from "@/app/types/cave";
import { makeCave, makePlayer, setCell } from "@/__tests__/helpers/vision-cave";

const WIDTH = 160;
const HEIGHT = 60;

// Mapa de 160 × 60 com paredes espalhadas (sorteio fixo, para o teste não oscilar).
function bigCave(playerSpots: Position[]): Cave {
  const cave = makeCave(".", playerSpots.map((spot, i) => makePlayer(`p${i}`, i % 2 ? "azul" : "vermelho", spot.x, spot.y)));
  let seed = 12345;
  const random = () => (seed = (seed * 1664525 + 1013904223) % 4294967296) / 4294967296;
  const cells: CellChar[] = [];
  for (let y = 0; y < HEIGHT; y++) {
    for (let x = 0; x < WIDTH; x++) {
      const border = x === 0 || y === 0 || x === WIDTH - 1 || y === HEIGHT - 1;
      const cell: CellChar = random() < 0.25 ? "#" : ".";
      cells.push(border ? "X" : cell);
    }
  }
  cave.map = { ...cave.map, width: WIDTH, height: HEIGHT, cells };
  for (const player of cave.players.values()) setCell(cave, player.position.x, player.position.y, ".");
  return cave;
}

// Cálculo de antes: monta a lista de pontos da linha e confere um a um.
function referenceLineOfSight(cave: Cave, from: Position, to: Position): boolean {
  const cellAt = (x: number, y: number): CellChar | null =>
    x < 0 || y < 0 || x >= cave.map.width || y >= cave.map.height ? null : cave.map.cells[y * cave.map.width + x];
  const line: Position[] = [];
  const dx = Math.abs(to.x - from.x);
  const dy = Math.abs(to.y - from.y);
  const stepX = from.x < to.x ? 1 : -1;
  const stepY = from.y < to.y ? 1 : -1;
  let error = dx - dy;
  let x = from.x;
  let y = from.y;
  while (true) {
    line.push({ x, y });
    if (x === to.x && y === to.y) break;
    const doubled = 2 * error;
    if (doubled > -dy) {
      error -= dy;
      x += stepX;
    }
    if (doubled < dx) {
      error += dx;
      y += stepY;
    }
  }
  const targetCell = cellAt(to.x, to.y);
  for (let i = 1; i < line.length; i++) {
    const previous = line[i - 1];
    const current = line[i];
    if (i < line.length - 1) {
      const cell = cellAt(current.x, current.y);
      if (cell === null || blocksSight(cell)) return false;
    }
    if (current.x !== previous.x && current.y !== previous.y && !blocksSight(targetCell ?? ".")) {
      const sideX = cellAt(current.x, previous.y);
      const sideY = cellAt(previous.x, current.y);
      if (sideX && sideY && blocksSight(sideX) && blocksSight(sideY)) return false;
    }
  }
  return true;
}

function averageMs(runs: number, action: () => void): number {
  action();
  const start = performance.now();
  for (let i = 0; i < runs; i++) action();
  return (performance.now() - start) / runs;
}

describe("be20 — visão rápida no servidor", () => {
  it("@spec:AC-227 a linha de visão sem alocação dá o mesmo resultado do cálculo anterior", () => {
    const spots = [{ x: 10, y: 10 }, { x: 80, y: 30 }, { x: 150, y: 55 }, { x: 40, y: 5 }];
    const cave = bigCave(spots);
    for (const from of spots) {
      const rows = visibleMapRows(cave, from);
      for (let y = 0; y < HEIGHT; y++) {
        for (let x = 0; x < WIDTH; x++) {
          const expected = referenceLineOfSight(cave, from, { x, y });
          expect(hasLineOfSight(cave, from, { x, y })).toBe(expected);
          expect(rows[y][x] !== " ").toBe(expected);
        }
      }
    }
  });

  it("@spec:AC-227 a visão do mapa da view mostra exatamente as células visíveis de antes", () => {
    const spots = [{ x: 20, y: 20 }, { x: 100, y: 40 }];
    const cave = bigCave(spots);
    for (const [i, from] of spots.entries()) {
      const view = buildView(cave, `p${i}`);
      for (let y = 0; y < HEIGHT; y++) {
        for (let x = 0; x < WIDTH; x++) {
          const seen = view.sightRows?.[y][x] !== " ";
          expect(seen).toBe(referenceLineOfSight(cave, from, { x, y }));
        }
      }
    }
  });

  it("@spec:AC-228 mirar sem andar reaproveita a visão e monta a view em menos de 1 ms", () => {
    const cave = bigCave([{ x: 80, y: 30 }]);
    const first = buildView(cave, "p0");
    cave.players.get("p0")!.aimAngle = 90;
    const second = buildView(cave, "p0");
    expect(second.sightRows).toBe(first.sightRows);
    expect(averageMs(50, () => buildView(cave, "p0"))).toBeLessThan(1);
  });

  it("@spec:AC-229 andar recalcula a visão e monta a view em menos de 6 ms", () => {
    const cave = bigCave([{ x: 80, y: 30 }]);
    const player = cave.players.get("p0")!;
    let step = 0;
    const walk = () => {
      step++;
      player.position = { x: 80 + (step % 2), y: 30 };
      const view = buildView(cave, "p0");
      expect(view.sightRows).toHaveLength(HEIGHT);
    };
    expect(averageMs(30, walk)).toBeLessThan(6);
  });

  it("@spec:AC-229 mudar de célula gera uma visão nova", () => {
    const cave = bigCave([{ x: 80, y: 30 }]);
    const first = buildView(cave, "p0");
    cave.players.get("p0")!.position = { x: 81, y: 30 };
    const second = buildView(cave, "p0");
    expect(second.sightRows).not.toBe(first.sightRows);
  });

  it("@spec:AC-230 parede quebrada mostra o corredor de trás na próxima view", () => {
    const cave = makeCave(".", [makePlayer("a", "vermelho", 10, 20)]);
    for (let y = 1; y < 39; y++) setCell(cave, 15, y, "#");
    const before = buildView(cave, "a");
    expect(before.sightRows?.[20][25]).toBe(" ");
    setCell(cave, 15, 20, ".");
    const after = buildView(cave, "a");
    expect(after.sightRows?.[20][25]).toBe(".");
    expect(after.sightRows).not.toBe(before.sightRows);
  });

  it("@spec:AC-231 célula acesa só aparece se houver linha de visão até ela", () => {
    const cave = makeCave(".", [makePlayer("a", "vermelho", 10, 20)]);
    for (let y = 1; y < 39; y++) setCell(cave, 15, y, "#");
    cave.explosions.push({ id: 1, position: { x: 12, y: 20 }, radius: 0, at: 0 });
    cave.explosions.push({ id: 2, position: { x: 18, y: 20 }, radius: 0, at: 0 });
    const view = buildView(cave, "a");
    const col = (x: number) => x - view.origin.x;
    const row = 20 - view.origin.y;
    expect(row).toBeLessThan(VIEW_HEIGHT);
    expect(col(18)).toBeLessThan(VIEW_WIDTH);
    expect(view.lit).toContainEqual({ x: col(12), y: row });
    expect(view.lit).not.toContainEqual({ x: col(18), y: row });
    expect(view.rows[row][col(18)]).toBe(" ");
  });
});
