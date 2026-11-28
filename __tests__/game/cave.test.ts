import { act, createCave, removePlayer, spawnPlayer, switchTeam } from "@/app/game/cave";
import type { CaveMap, CellChar } from "@/app/types/cave";

// Mapa pequeno montado à mão (sem depender do gerador): borda de rocha, miolo de
// parede e bases 5×5 em volta de (4,4) (vermelha) e (14,4) (azul).
function buildMap(): CaveMap {
  const width = 20;
  const height = 9;
  const cells: CellChar[] = [];
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const border = x === 0 || y === 0 || x === width - 1 || y === height - 1;
      cells.push(border ? "X" : "#");
    }
  }
  const flags = { vermelho: { x: 4, y: 4 }, azul: { x: 14, y: 4 } };
  for (const [team, flag] of Object.entries(flags)) {
    for (let y = flag.y - 2; y <= flag.y + 2; y++) {
      for (let x = flag.x - 2; x <= flag.x + 2; x++) {
        cells[y * width + x] = ".";
      }
    }
    cells[flag.y * width + flag.x] = team === "vermelho" ? "r" : "b";
  }
  return { width, height, cells, flags };
}

function setCell(map: CaveMap, x: number, y: number, c: CellChar) {
  map.cells[y * map.width + x] = c;
}
const getCell = (map: CaveMap, x: number, y: number) => map.cells[y * map.width + x];

function setup() {
  const cave = createCave(buildMap());
  const p1 = spawnPlayer(cave, "p1", "merlin", "vermelho");
  return { cave, p1 };
}

describe("regras da caverna", () => {
  it("@spec:AC-009 escolher o time leva o jogador para a base do time, ao lado da bandeira", () => {
    const { cave, p1 } = setup();
    const flag = cave.map.flags.vermelho;
    expect(Math.abs(p1.position.x - flag.x)).toBeLessThanOrEqual(2);
    expect(Math.abs(p1.position.y - flag.y)).toBeLessThanOrEqual(2);
    expect(getCell(cave.map, p1.position.x, p1.position.y)).toBe(".");
    const blue = spawnPlayer(cave, "p2", "viviane", "azul");
    expect(Math.abs(blue.position.x - cave.map.flags.azul.x)).toBeLessThanOrEqual(2);
  });

  it("@spec:AC-012 andar para uma célula vazia move uma célula nas quatro direções", () => {
    const { cave, p1 } = setup();
    const start = { x: p1.position.x, y: p1.position.y };
    expect(act(cave, "p1", "right", 1000)).toBe("moved");
    expect(p1.position).toEqual({ x: start.x + 1, y: start.y });
    act(cave, "p1", "down", 1100);
    expect(p1.position).toEqual({ x: start.x + 1, y: start.y + 1 });
    act(cave, "p1", "left", 1200);
    expect(p1.position).toEqual({ x: start.x, y: start.y + 1 });
    act(cave, "p1", "up", 1300);
    expect(p1.position).toEqual(start);
  });

  it("@spec:AC-013 andar contra parede quebra a parede, dá 1 ponto e mantém o jogador no lugar", () => {
    const { cave, p1 } = setup();
    p1.position = { x: 2, y: 2 };
    setCell(cave.map, 2, 1, "#");
    expect(p1.points).toBe(0);
    expect(act(cave, "p1", "up", 1000)).toBe("punched");
    expect(getCell(cave.map, 2, 1)).toBe(".");
    expect(p1.position).toEqual({ x: 2, y: 2 });
    expect(p1.points).toBe(1);
  });

  it("@spec:AC-014 rocha da borda não quebra", () => {
    const { cave, p1 } = setup();
    p1.position = { x: 1, y: 1 };
    setCell(cave.map, 1, 1, ".");
    expect(act(cave, "p1", "up", 1000)).toBe("blocked");
    expect(act(cave, "p1", "left", 2000)).toBe("blocked");
    expect(getCell(cave.map, 1, 0)).toBe("X");
    expect(getCell(cave.map, 0, 1)).toBe("X");
    expect(p1.position).toEqual({ x: 1, y: 1 });
    expect(p1.points).toBe(0);
  });

  it("@spec:AC-014 bandeira não quebra nem pode ser atravessada", () => {
    const { cave, p1 } = setup();
    const flag = cave.map.flags.vermelho;
    p1.position = { x: flag.x - 1, y: flag.y };
    expect(act(cave, "p1", "right", 1000)).toBe("blocked");
    expect(getCell(cave.map, flag.x, flag.y)).toBe("r");
    expect(p1.position).toEqual({ x: flag.x - 1, y: flag.y });
    expect(p1.points).toBe(0);
  });

  it("@spec:AC-016 segundo soco antes de 100 ms é ignorado e volta a funcionar depois", () => {
    const { cave, p1 } = setup();
    p1.position = { x: 2, y: 3 };
    setCell(cave.map, 2, 2, "#");
    setCell(cave.map, 1, 3, "#");
    expect(act(cave, "p1", "up", 1000)).toBe("punched");
    expect(act(cave, "p1", "left", 1050)).toBe("too-soon");
    expect(getCell(cave.map, 1, 3)).toBe("#");
    expect(p1.points).toBe(1);
    expect(act(cave, "p1", "left", 1100)).toBe("punched");
    expect(getCell(cave.map, 1, 3)).toBe(".");
    expect(p1.points).toBe(2);
  });

  it("@spec:AC-016 andar respeita intervalo mínimo de 100 ms entre passos", () => {
    const { cave, p1 } = setup();
    const start = { x: p1.position.x, y: p1.position.y };
    expect(act(cave, "p1", "right", 1000)).toBe("moved");
    expect(act(cave, "p1", "right", 1099)).toBe("too-soon");
    expect(p1.position).toEqual({ x: start.x + 1, y: start.y });
    expect(act(cave, "p1", "right", 1100)).toBe("moved");
    expect(p1.position).toEqual({ x: start.x + 2, y: start.y });
  });

  it("@spec:AC-022 trocar de time leva à outra base e mantém os pontos", () => {
    const { cave, p1 } = setup();
    p1.points = 3;
    switchTeam(cave, "p1", "azul");
    const flag = cave.map.flags.azul;
    expect(p1.team).toBe("azul");
    expect(Math.abs(p1.position.x - flag.x)).toBeLessThanOrEqual(2);
    expect(Math.abs(p1.position.y - flag.y)).toBeLessThanOrEqual(2);
    expect(p1.points).toBe(3);
  });

  it("@spec:AC-024 jogadores podem ocupar a mesma célula", () => {
    const { cave, p1 } = setup();
    const p2 = spawnPlayer(cave, "p2", "viviane", "vermelho");
    p1.position = { x: 3, y: 3 };
    p2.position = { x: 4, y: 3 };
    expect(act(cave, "p1", "right", 1000)).toBe("moved");
    expect(p1.position).toEqual(p2.position);
  });

  it("jogador removido sai da caverna e ações dele são ignoradas", () => {
    const { cave } = setup();
    removePlayer(cave, "p1");
    expect(cave.players.size).toBe(0);
    expect(act(cave, "p1", "right", 1000)).toBe("unknown-player");
  });
});
