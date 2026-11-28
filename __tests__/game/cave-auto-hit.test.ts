import { attack, move, selectSlot } from "@/app/game/cave";
import { getCell, setCell, setCrackedWall, setup } from "@/test-utils/cave-fixture";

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
    expect(move(cave, "p1", "up", 1000)).toBe("punched"); // racha (vida 2, be11)
    expect(getCell(cave.map, 2, 1)).toBe("#");
    expect(move(cave, "p1", "up", 1200)).toBe("punched"); // quebra
    expect(getCell(cave.map, 2, 1)).toBe(".");
    expect(p1.position).toEqual({ x: 2, y: 2 });
    expect(p1.facing).toBe("up");
    expect(p1.points).toBe(1);
    expect(p1.punches).toBe(2);
  });

  it("@spec:AC-065 o golpe automático espera o dobro do intervalo da arma; o Espaço não", () => {
    const { cave, p1 } = setup();
    p1.position = { x: 2, y: 3 };
    // Paredes já rachadas: cada golpe quebra uma (vida 2, be11).
    setCrackedWall(cave, 2, 2);
    setCrackedWall(cave, 2, 1);

    expect(move(cave, "p1", "up", 1000)).toBe("punched"); // quebra (2,2)
    expect(move(cave, "p1", "up", 1100)).toBe("moved"); // anda para (2,2)
    expect(move(cave, "p1", "up", 1150)).toBe("too-soon"); // 150 ms < 200 ms (2 × 100 ms do soco)
    expect(getCell(cave.map, 2, 1)).toBe("#");
    expect(move(cave, "p1", "up", 1200)).toBe("punched"); // 200 ms depois do golpe
    expect(getCell(cave.map, 2, 1)).toBe(".");

    // O Espaço continua no intervalo normal da arma (100 ms).
    p1.facing = "right";
    setCrackedWall(cave, 3, 2);
    expect(attack(cave, "p1", 1300)).toBe("broke");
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
