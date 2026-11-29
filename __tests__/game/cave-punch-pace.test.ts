import { attack, move } from "@/app/game/cave";
import { getCell, setCell, setup } from "@/test-utils/cave-fixture";

// Corredor de paredes acima do jogador (fixture: borda de rocha em y = 0).
function facingWallColumn() {
  const { cave, p1 } = setup();
  p1.position = { x: 2, y: 3 };
  p1.facing = "up";
  setCell(cave.map, 2, 2, "#");
  setCell(cave.map, 2, 1, "#");
  return { cave, p1 };
}

describe("ritmo do soco", () => {
  // be11: o ritmo vem da vida da parede (2 socos de 100 ms), não do intervalo do soco.
  it("@spec:AC-070 com o Espaço, o soco bate num bloco no máximo a cada 300 ms", () => {
    const { cave, p1 } = facingWallColumn();
    p1.facing = "right";
    setCell(cave.map, 3, 3, "#");
    expect(attack(cave, "p1", 1000)).toBe("cracked");
    expect(attack(cave, "p1", 1200)).toBe("too-soon");
    expect(attack(cave, "p1", 1300)).toBe("broke"); // 1º bloco
    p1.facing = "up";
    expect(attack(cave, "p1", 1500)).toBe("too-soon");
    expect(attack(cave, "p1", 1600)).toBe("cracked");
    expect(getCell(cave.map, 2, 2)).toBe("#");
    expect(attack(cave, "p1", 1900)).toBe("broke"); // 2º bloco, 300 ms depois
    expect(getCell(cave.map, 2, 2)).toBe(".");
  });

  it("@spec:AC-071 encostar quebra no máximo um bloco a cada 400 ms", () => {
    const { cave } = facingWallColumn();
    expect(move(cave, "p1", "up", 1000)).toBe("punched"); // racha (2,2)
    expect(move(cave, "p1", "up", 1100)).toBe("too-soon"); // 100 ms < 200 ms
    expect(move(cave, "p1", "up", 1200)).toBe("punched"); // quebra (2,2): 1º bloco
    expect(move(cave, "p1", "up", 1300)).toBe("moved"); // entra em (2,2)
    expect(move(cave, "p1", "up", 1400)).toBe("punched"); // racha (2,1)
    expect(move(cave, "p1", "up", 1500)).toBe("too-soon");
    expect(getCell(cave.map, 2, 1)).toBe("#");
    expect(move(cave, "p1", "up", 1600)).toBe("punched"); // 2º bloco, 400 ms depois
    expect(getCell(cave.map, 2, 1)).toBe(".");
  });

  it("@spec:AC-072 segurar Espaço e andar juntos não passa de um bloco a cada 200 ms", () => {
    const { cave, p1 } = setup();
    // Corredor horizontal de paredes à direita, na linha y = 7 (abaixo da base).
    p1.position = { x: 1, y: 7 };
    for (let x = 2; x < cave.map.width - 1; x++) setCell(cave.map, x, 7, "#");
    p1.facing = "right";

    // Como o navegador com as duas teclas seguradas: move + attack a cada 50 ms, por 2 s.
    for (let now = 1000; now < 3000; now += 50) {
      move(cave, "p1", "right", now);
      attack(cave, "p1", now);
    }
    expect(p1.points).toBeLessThanOrEqual(10); // 2000 ms / 200 ms
    expect(p1.points).toBeGreaterThanOrEqual(9);
  });
});
