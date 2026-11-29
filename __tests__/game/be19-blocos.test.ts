import { attack } from "@/app/game/cave";
import { buyItem } from "@/app/game/shop";
import { getCell, setCell, setup } from "@/test-utils/cave-fixture";

// Jogador vermelho na beirada da base (6, 4), olhando para a direita: a
// célula da frente é (7, 4).
function atBaseEdge() {
  const ctx = setup();
  ctx.p1.position = { x: 6, y: 4 };
  ctx.p1.exact = { x: 6, y: 4 };
  return ctx;
}

describe("be19 — bloco escuro", () => {
  it("@spec:AC-212 o bloco escuro aguenta 4 socos e cai no 5º, dando 1 ponto de matéria", () => {
    const { cave, p1 } = atBaseEdge();
    setCell(cave.map, 7, 4, "D");

    for (let hit = 1; hit <= 4; hit++) {
      expect(attack(cave, "p1", hit * 1000, 0)).toBe("cracked");
      expect(getCell(cave.map, 7, 4)).toBe("D");
    }
    expect(p1.points).toBe(0);
    expect(attack(cave, "p1", 5000, 0)).toBe("broke");
    expect(getCell(cave.map, 7, 4)).toBe(".");
    expect(p1.points).toBe(1);
  });

  it("@spec:AC-212 com a Picareta o bloco escuro cai no 5º golpe e a parede roxa no 2º", () => {
    const { cave, p1 } = atBaseEdge();
    p1.points = 6;
    expect(buyItem(cave, "p1", "picareta")).toBe("bought");
    setCell(cave.map, 7, 4, "D");
    setCell(cave.map, 8, 4, "#");

    attack(cave, "p1", 1000, 0);
    expect(getCell(cave.map, 8, 4)).toBe("#");
    attack(cave, "p1", 2000, 0);
    expect(getCell(cave.map, 8, 4)).toBe(".");
    expect(getCell(cave.map, 7, 4)).toBe("D");

    for (let hit = 3; hit <= 5; hit++) attack(cave, "p1", hit * 1000, 0);
    expect(getCell(cave.map, 7, 4)).toBe(".");
  });
});
