import { attack, selectSlot } from "@/app/game/cave";
import { getCell, place, setCell, setCrackedWall, setup, walkCell } from "@/test-utils/cave-fixture";

describe("regras da caverna: bater com Espaço", () => {
  it("@spec:AC-013 Espaço soca a parede para onde o boneco está virado, dá 1 ponto e mantém o jogador no lugar", () => {
    const { cave, p1 } = setup();
    p1.position = { x: 2, y: 2 };
    setCell(cave.map, 2, 1, "#");
    setCell(cave.map, 3, 2, "#");
    // Vira para a parede sem encostar nela (encostar com o soco já quebraria — be06).
    p1.facing = "up";
    expect(p1.points).toBe(0);
    expect(attack(cave, "p1", 2000)).toBe("cracked"); // parede com vida 2 (be11)
    expect(attack(cave, "p1", 2300)).toBe("broke"); // be21: 300 ms entre socos em bloco
    expect(getCell(cave.map, 2, 1)).toBe(".");
    expect(getCell(cave.map, 3, 2)).toBe("#"); // a parede ao lado, fora da direção, fica inteira
    expect(p1.position).toEqual({ x: 2, y: 2 });
    expect(p1.points).toBe(1);
  });

  it("@spec:AC-014 Espaço contra a rocha da borda não quebra", () => {
    const { cave, p1 } = setup();
    place(p1, 1, 1);
    setCell(cave.map, 1, 1, ".");
    expect(attack(cave, "p1", 2000, -90)).toBe("swung"); // para cima
    expect(attack(cave, "p1", 4000, 180)).toBe("swung"); // para a esquerda
    expect(getCell(cave.map, 1, 0)).toBe("X");
    expect(getCell(cave.map, 0, 1)).toBe("X");
    expect(p1.position).toEqual({ x: 1, y: 1 });
    expect(p1.points).toBe(0);
  });

  // Fase B (7281775): a bandeira não tem colisão; o golpe continua sem quebrá-la.
  it("@spec:AC-014 Espaço contra a bandeira não quebra (e dá para andar por cima dela)", () => {
    const { cave, p1 } = setup();
    const flag = cave.map.flags.vermelho;
    place(p1, flag.x - 1, flag.y);
    expect(attack(cave, "p1", 1000, 0)).toBe("swung");
    expect(getCell(cave.map, flag.x, flag.y)).toBe("r");
    expect(p1.points).toBe(0);
    walkCell(cave, "p1", "right", 2000);
    expect(p1.position).toEqual(flag);
    expect(getCell(cave.map, flag.x, flag.y)).toBe("r");
  });

  it("@spec:AC-016 o soco tem alcance 1: parede a duas células não quebra", () => {
    const { cave, p1 } = setup();
    p1.position = { x: 2, y: 3 };
    p1.facing = "up";
    setCell(cave.map, 2, 2, ".");
    setCell(cave.map, 2, 1, "#");
    expect(attack(cave, "p1", 1000)).toBe("swung");
    expect(getCell(cave.map, 2, 1)).toBe("#");
    expect(p1.points).toBe(0);
  });

  it("@spec:AC-016 segundo soco antes de 100 ms é ignorado e volta a funcionar depois", () => {
    const { cave, p1 } = setup();
    p1.position = { x: 2, y: 3 };
    setCrackedWall(cave, 2, 2);
    setCrackedWall(cave, 1, 3);
    p1.facing = "up";
    expect(attack(cave, "p1", 1000)).toBe("broke");
    p1.facing = "left";
    expect(attack(cave, "p1", 1050)).toBe("too-soon");
    expect(getCell(cave.map, 1, 3)).toBe("#");
    expect(p1.points).toBe(1);
    // be21: depois de acertar um bloco o soco espera 300 ms (100 ms não basta).
    expect(attack(cave, "p1", 1100)).toBe("too-soon");
    expect(attack(cave, "p1", 1300)).toBe("broke");
    expect(getCell(cave.map, 1, 3)).toBe(".");
    expect(p1.points).toBe(2);
  });

  it("@spec:AC-029 espaço vazio selecionado não bate: a parede fica inteira e sem ponto", () => {
    const { cave, p1 } = setup();
    place(p1, 2, 2);
    setCell(cave.map, 2, 1, "#");
    selectSlot(cave, "p1", 3);
    walkCell(cave, "p1", "up", 1000); // com espaço vazio, encostar só vira
    expect(attack(cave, "p1", 2000)).toBe("no-weapon");
    expect(getCell(cave.map, 2, 1)).toBe("#");
    expect(p1.points).toBe(0);
    expect(p1.punches).toBe(0);
  });

  it("@spec:AC-037 soco no ar sai, conta o golpe, não muda o mapa nem dá ponto e respeita os 100 ms", () => {
    const { cave, p1 } = setup();
    p1.position = { x: 4, y: 3 };
    p1.facing = "up"; // (4,2) é caminho da base
    const before = [...cave.map.cells];
    expect(attack(cave, "p1", 1000)).toBe("swung");
    expect(p1.punches).toBe(1);
    expect(cave.map.cells).toEqual(before);
    expect(p1.points).toBe(0);
    expect(attack(cave, "p1", 1050)).toBe("too-soon");
    expect(p1.punches).toBe(1);
    expect(attack(cave, "p1", 1100)).toBe("swung");
    expect(p1.punches).toBe(2);
  });
});
