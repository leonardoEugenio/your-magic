import { attack, move, selectSlot } from "@/app/game/cave";
import { getCell, setCell, setup } from "@/test-utils/cave-fixture";

// O vermelho do fixture nasce na base (4,4); a célula (2,1) acima de (2,2) é parede.
function atWallBelow() {
  const { cave, p1 } = setup();
  p1.position = { x: 2, y: 2 };
  setCell(cave.map, 2, 1, "#");
  return { cave, p1 };
}

describe("golpe automático corpo a corpo", () => {
  it("@spec:AC-064 encostar andando com o soco quebra a parede, dá o ponto e anima o soco", () => {
    const { cave, p1 } = atWallBelow();
    expect(move(cave, "p1", "up", 1000)).toBe("punched");
    expect(getCell(cave.map, 2, 1)).toBe(".");
    expect(p1.position).toEqual({ x: 2, y: 2 });
    expect(p1.facing).toBe("up");
    expect(p1.points).toBe(1);
    expect(p1.punches).toBe(1);
  });

  it("@spec:AC-065 o golpe automático espera o dobro do intervalo da arma; o Espaço não", () => {
    const { cave, p1 } = atWallBelow();
    setCell(cave.map, 2, 0, "#");
    p1.position = { x: 2, y: 3 };
    setCell(cave.map, 2, 2, "#");

    expect(move(cave, "p1", "up", 1000)).toBe("punched"); // quebra (2,2)
    expect(move(cave, "p1", "up", 1100)).toBe("moved"); // anda para (2,2)
    expect(move(cave, "p1", "up", 1300)).toBe("too-soon"); // 300 ms < 400 ms (2 × 200 ms do soco)
    expect(getCell(cave.map, 2, 1)).toBe("#");
    expect(move(cave, "p1", "up", 1400)).toBe("punched"); // 400 ms depois do golpe
    expect(getCell(cave.map, 2, 1)).toBe(".");

    // O Espaço continua no intervalo normal da arma (200 ms).
    p1.facing = "right";
    setCell(cave.map, 3, 2, "#");
    expect(attack(cave, "p1", 1600)).toBe("broke");
    expect(p1.points).toBe(3);
  });

  it("@spec:AC-066 rocha, bandeira e espaço vazio continuam bloqueando", () => {
    const { cave, p1 } = setup();
    p1.position = { x: 1, y: 2 };
    expect(move(cave, "p1", "left", 1000)).toBe("blocked"); // rocha da borda em (0,2)
    p1.position = { x: 3, y: 4 };
    expect(move(cave, "p1", "right", 2000)).toBe("blocked"); // bandeira vermelha em (4,4)
    expect(getCell(cave.map, 4, 4)).toBe("r");

    p1.position = { x: 2, y: 2 };
    setCell(cave.map, 2, 1, "#");
    selectSlot(cave, "p1", 1); // espaço vazio
    expect(move(cave, "p1", "up", 3000)).toBe("blocked");
    expect(getCell(cave.map, 2, 1)).toBe("#");
    expect(p1.points).toBe(0);
    expect(p1.punches).toBe(0);
  });
});
