import {
  cycleSlot,
  move,
  removePlayer,
  selectSlot,
  spawnPlayer,
  switchTeam,
  attack,
} from "@/app/game/cave";
import { getCell, setCell, setup } from "@/test-utils/cave-fixture";

describe("regras da caverna: time, passos e barra de armas", () => {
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
    expect(move(cave, "p1", "right", 1000)).toBe("moved");
    expect(p1.position).toEqual({ x: start.x + 1, y: start.y });
    move(cave, "p1", "down", 1100);
    expect(p1.position).toEqual({ x: start.x + 1, y: start.y + 1 });
    move(cave, "p1", "left", 1200);
    expect(p1.position).toEqual({ x: start.x, y: start.y + 1 });
    move(cave, "p1", "up", 1300);
    expect(p1.position).toEqual(start);
    expect(p1.steps).toBe(4);
  });

  it("@spec:AC-016 andar respeita intervalo de 100 ms entre passos (até 20 ms de tolerância)", () => {
    const { cave, p1 } = setup();
    const start = { x: p1.position.x, y: p1.position.y };
    expect(move(cave, "p1", "right", 1000)).toBe("moved");
    expect(move(cave, "p1", "right", 1079)).toBe("too-soon");
    expect(p1.position).toEqual({ x: start.x + 1, y: start.y });
    expect(move(cave, "p1", "right", 1080)).toBe("moved");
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
    expect(move(cave, "p1", "right", 1000)).toBe("moved");
    expect(p1.position).toEqual(p2.position);
  });

  it("@spec:AC-025 sem arma corpo a corpo, andar contra a parede só bloqueia e vira o boneco", () => {
    const { cave, p1 } = setup();
    p1.position = { x: 2, y: 2 };
    setCell(cave.map, 2, 1, "#");
    selectSlot(cave, "p1", 1); // espaço vazio da barra
    expect(p1.facing).toBe("right"); // o Vermelho nasce olhando para o inimigo
    expect(move(cave, "p1", "up", 1000)).toBe("blocked");
    expect(p1.position).toEqual({ x: 2, y: 2 });
    expect(getCell(cave.map, 2, 1)).toBe("#");
    expect(p1.points).toBe(0);
    expect(p1.facing).toBe("up");
  });

  it("@spec:AC-027 teclas 1 a 9 selecionam o espaço", () => {
    const { cave, p1 } = setup();
    expect(p1.selectedSlot).toBe(0);
    expect(selectSlot(cave, "p1", 3)).toBe(true); // tecla 4
    expect(p1.selectedSlot).toBe(3);
    expect(selectSlot(cave, "p1", 8)).toBe(true);
    expect(p1.selectedSlot).toBe(8);
    expect(selectSlot(cave, "p1", 9)).toBe(false); // fora da barra
    expect(selectSlot(cave, "p1", -1)).toBe(false);
    expect(p1.selectedSlot).toBe(8);
  });

  it("@spec:AC-028 rodinha passa para o próximo ou o anterior, com volta nas pontas", () => {
    const { cave, p1 } = setup();
    selectSlot(cave, "p1", 8);
    cycleSlot(cave, "p1", 1);
    expect(p1.selectedSlot).toBe(0);
    cycleSlot(cave, "p1", -1);
    expect(p1.selectedSlot).toBe(8);
    cycleSlot(cave, "p1", -1);
    expect(p1.selectedSlot).toBe(7);
    cycleSlot(cave, "p1", 1);
    expect(p1.selectedSlot).toBe(8);
  });

  it("jogador removido sai da caverna e ações dele são ignoradas", () => {
    const { cave } = setup();
    removePlayer(cave, "p1");
    expect(cave.players.size).toBe(0);
    expect(move(cave, "p1", "right", 1000)).toBe("unknown-player");
    expect(attack(cave, "p1", 1000)).toBe("unknown-player");
    expect(selectSlot(cave, "p1", 1)).toBe(false);
    expect(cycleSlot(cave, "p1", 1)).toBe(false);
  });
});
