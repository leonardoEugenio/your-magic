import { buildView } from "@/app/game/vision";
import type { Cave, CavePlayer, CellChar } from "@/app/types/cave";
import { SLOT_COUNT, punchSlot, VIEW_HEIGHT, VIEW_WIDTH } from "@/app/types/cave";
import type { Team } from "@/app/types/room";

const WIDTH = 60;
const HEIGHT = 40;

function makePlayer(id: string, team: Team, x: number, y: number): CavePlayer {
  return {
    id,
    username: id,
    team,
    position: { x, y },
    points: 0,
    facing: "right",
    aimAngle: 0,
    lookAngle: 0,
    slots: [punchSlot(), ...Array<null>(SLOT_COUNT - 1).fill(null)],
    selectedSlot: 0,
    steps: 0,
    punches: 0,
    forges: 0,
    lastMoveAt: 0,
    lastPunchAt: 0,
    health: 100,
    dashes: 0,
    reloadReadyAt: -Infinity,
  };
}

// Caverna montada à mão: borda de rocha, miolo `fill`, bandeiras fixas.
function makeCave(fill: CellChar, players: CavePlayer[]): Cave {
  const cells: CellChar[] = [];
  for (let y = 0; y < HEIGHT; y++) {
    for (let x = 0; x < WIDTH; x++) {
      const border = x === 0 || y === 0 || x === WIDTH - 1 || y === HEIGHT - 1;
      cells.push(border ? "X" : fill);
    }
  }
  return {
    map: { width: WIDTH, height: HEIGHT, cells, flags: { vermelho: { x: 5, y: 20 }, azul: { x: 54, y: 20 } } },
    players: new Map(players.map((p) => [p.id, p])),
    projectiles: [],
    explosions: [],
    charges: [],
    wallDamage: new Map(),
  };
}

function setCell(cave: Cave, x: number, y: number, cell: CellChar) {
  cave.map.cells[y * cave.map.width + x] = cell;
}

describe("visão do jogador", () => {
  it("@spec:AC-017 mostra uma janela de 21 × 19 com o jogador no centro", () => {
    const cave = makeCave(".", [makePlayer("a", "vermelho", 30, 20)]);
    setCell(cave, 30, 20, "r"); // marca a célula do centro para identificá-la
    const view = buildView(cave, "a");
    expect(view.rows).toHaveLength(VIEW_HEIGHT);
    view.rows.forEach((row) => expect(row).toHaveLength(VIEW_WIDTH));
    const centerY = Math.floor(VIEW_HEIGHT / 2);
    expect(view.rows[centerY][10]).toBe("r");
    // Topo e base da janela ficam a 9 células: dentro do raio.
    expect(view.rows[0][10]).toBe(".");
    expect(view.rows[VIEW_HEIGHT - 1][10]).toBe(".");
    // Os cantos ficam além do raio de visão (AC-097).
    expect(view.rows[0][0]).toBe(" ");
    expect(view.rows[VIEW_HEIGHT - 1][VIEW_WIDTH - 1]).toBe(" ");
  });

  it("@spec:AC-017 fora do mapa fica escondido", () => {
    const cave = makeCave(".", [makePlayer("a", "vermelho", 2, 2)]);
    const view = buildView(cave, "a");
    expect(view.rows[0].slice(0, 8)).toBe(" ".repeat(8));
    expect(view.rows[Math.floor(VIEW_HEIGHT / 2)][10]).toBe(".");
  });

  it("@spec:AC-018 células atrás das paredes ficam escuras e as paredes aparecem", () => {
    const cave = makeCave(".", [makePlayer("a", "vermelho", 30, 20)]);
    for (const [x, y] of [[29, 19], [30, 19], [31, 19], [29, 20], [31, 20], [29, 21], [30, 21], [31, 21]]) {
      setCell(cave, x, y, "#");
    }
    const view = buildView(cave, "a");
    expect(view.rows[8].slice(9, 12)).toBe("###");
    expect(view.rows[Math.floor(VIEW_HEIGHT / 2)][9]).toBe("#");
    expect(view.rows[Math.floor(VIEW_HEIGHT / 2)][11]).toBe("#");
    expect(view.rows[10].slice(9, 12)).toBe("###");
    expect(view.rows[Math.floor(VIEW_HEIGHT / 2)][14]).toBe(" ");
    expect(view.rows[5][10]).toBe(" ");
    expect(view.rows[14][10]).toBe(" ");
  });

  it("@spec:AC-018 mundo de parede mostra só as paredes vizinhas", () => {
    const cave = makeCave("#", [makePlayer("a", "vermelho", 30, 20)]);
    setCell(cave, 30, 20, ".");
    const view = buildView(cave, "a");
    expect(view.rows[Math.floor(VIEW_HEIGHT / 2)].slice(9, 12)).toBe("#.#");
    expect(view.rows[Math.floor(VIEW_HEIGHT / 2)][13]).toBe(" ");
  });

  it("@spec:AC-019 jogadores separados por parede não se veem; com caminho aberto, se veem", () => {
    const cave = makeCave(".", [makePlayer("a", "vermelho", 30, 20), makePlayer("b", "azul", 35, 20)]);
    for (let y = 18; y <= 22; y++) setCell(cave, 32, y, "#");
    expect(buildView(cave, "a").players).toEqual([]);
    expect(buildView(cave, "b").players).toEqual([]);

    setCell(cave, 32, 20, ".");
    expect(buildView(cave, "a").players).toMatchObject([{ username: "b", team: "azul", x: 15, y: Math.floor(VIEW_HEIGHT / 2) }]);
    expect(buildView(cave, "b").players).toMatchObject([{ username: "a", team: "vermelho", x: 5, y: Math.floor(VIEW_HEIGHT / 2) }]);
  });

  it("@spec:AC-019 jogador fora da janela não aparece mesmo em campo aberto", () => {
    const cave = makeCave(".", [makePlayer("a", "vermelho", 10, 20), makePlayer("b", "azul", 40, 20)]);
    expect(buildView(cave, "a").players).toEqual([]);
  });

  it("@spec:AC-097 em campo aberto, só as células a até nove de distância chegam", () => {
    const cave = makeCave(".", [makePlayer("a", "vermelho", 30, 20)]);
    const view = buildView(cave, "a");
    view.rows.forEach((row, y) =>
      Array.from(row).forEach((char, x) => {
        const dx = x - 10;
        const dy = y - Math.floor(VIEW_HEIGHT / 2);
        expect([x, y, char]).toEqual([x, y, dx * dx + dy * dy <= 81 ? "." : " "]);
      }),
    );
    // 9 para a direita ainda aparece; 10 já não.
    const centerY = Math.floor(VIEW_HEIGHT / 2);
    expect(view.rows[centerY][19]).toBe(".");
    expect(view.rows[centerY][20]).toBe(" ");
    // Diagonal (7, 7): 98 > 81, fora do raio.
    expect(view.rows[centerY - 7][3]).toBe(" ");
  });

  it("@spec:AC-206 jogador e terreno a nove células aparecem em campo aberto", () => {
    const cave = makeCave(".", [makePlayer("a", "vermelho", 30, 20), makePlayer("b", "azul", 39, 20)]);
    const view = buildView(cave, "a");
    expect(view.players).toMatchObject([{ username: "b", x: 19, y: Math.floor(VIEW_HEIGHT / 2) }]);
    expect(view.rows[Math.floor(VIEW_HEIGHT / 2)][19]).toBe(".");
  });

  it("@spec:AC-207 parede entre jogadores mantém o inimigo oculto", () => {
    const cave = makeCave(".", [makePlayer("a", "vermelho", 30, 20), makePlayer("b", "azul", 39, 20)]);
    setCell(cave, 35, 20, "#");
    const view = buildView(cave, "a");
    expect(view.players).toEqual([]);
    expect(view.rows[Math.floor(VIEW_HEIGHT / 2)][15]).toBe("#");
    expect(view.rows[Math.floor(VIEW_HEIGHT / 2)][19]).toBe(" ");
  });

  it("@spec:AC-097 a view traz a célula do mapa no canto superior esquerdo da janela", () => {
    const cave = makeCave(".", [makePlayer("a", "vermelho", 30, 20)]);
    expect(buildView(cave, "a").origin).toEqual({ x: 20, y: 11 });
  });

  it("@spec:AC-097 jogador a mais de nove células não aparece, mesmo dentro da janela", () => {
    const cave = makeCave(".", [makePlayer("a", "vermelho", 30, 20), makePlayer("b", "azul", 40, 20)]);
    expect(buildView(cave, "a").players).toEqual([]);
    cave.players.get("b")!.position = { x: 39, y: 20 };
    expect(buildView(cave, "a").players).toMatchObject([{ username: "b", x: 19, y: Math.floor(VIEW_HEIGHT / 2) }]);
  });

  it("@spec:AC-020 jogador vermelho na base vê a seta apontando para a direita", () => {
    const cave = makeCave(".", [makePlayer("a", "vermelho", 5, 20)]);
    expect(buildView(cave, "a").arrowAngle).toBeCloseTo(0);
  });

  it("@spec:AC-020 a seta é recalculada a partir da nova posição e usa a bandeira do outro time", () => {
    const azul = makeCave(".", [makePlayer("a", "azul", 54, 20)]);
    expect(Math.abs(buildView(azul, "a").arrowAngle)).toBeCloseTo(180);

    const vermelho = makeCave(".", [makePlayer("r", "vermelho", 54, 10)]);
    expect(buildView(vermelho, "r").arrowAngle).toBeCloseTo(90);
    vermelho.players.get("r")!.position = { x: 54, y: 30 };
    expect(buildView(vermelho, "r").arrowAngle).toBeCloseTo(-90);
  });

  it("@spec:AC-026 a view traz 9 espaços com o soco no primeiro, já selecionado, e os demais vazios", () => {
    const cave = makeCave(".", [makePlayer("a", "vermelho", 30, 20)]);
    const view = buildView(cave, "a");
    expect(view.slots).toHaveLength(9);
    expect(view.slots[0]).toBe("soco");
    expect(view.slots.slice(1)).toEqual(Array(8).fill(null));
    expect(view.selectedSlot).toBe(0);
  });

  it("@spec:AC-033 o rosto olha para onde o boneco virou, na view dele e na de quem o enxerga", () => {
    const cave = makeCave(".", [makePlayer("a", "vermelho", 30, 20), makePlayer("b", "azul", 32, 20)]);
    expect(buildView(cave, "a").self.facing).toBe("right");
    cave.players.get("a")!.facing = "down";
    expect(buildView(cave, "a").self.facing).toBe("down");
    expect(buildView(cave, "b").players[0].facing).toBe("down");
  });

  it("@spec:AC-036 a arma selecionada aparece na mão; espaço vazio deixa a mão vazia", () => {
    const cave = makeCave(".", [makePlayer("a", "vermelho", 30, 20), makePlayer("b", "azul", 32, 20)]);
    expect(buildView(cave, "a").self.weapon).toBe("soco");
    expect(buildView(cave, "b").players[0].weapon).toBe("soco");
    cave.players.get("a")!.selectedSlot = 3;
    expect(buildView(cave, "a").self.weapon).toBeNull();
    expect(buildView(cave, "b").players[0].weapon).toBeNull();
  });
});
