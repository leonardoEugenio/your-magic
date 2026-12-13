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
  it("@spec:AC-212 o bloco escuro aguenta 4 socos e cai no 5º, dando 2 pontos de matéria", () => {
    const { cave, p1 } = atBaseEdge();
    setCell(cave.map, 7, 4, "D");

    for (let hit = 1; hit <= 4; hit++) {
      expect(attack(cave, "p1", hit * 1000, 0)).toBe("cracked");
      expect(getCell(cave.map, 7, 4)).toBe("D");
    }
    expect(p1.points).toBe(0);
    expect(attack(cave, "p1", 5000, 0)).toBe("broke");
    expect(getCell(cave.map, 7, 4)).toBe(".");
    expect(p1.points).toBe(2);
  });

  it("@spec:AC-212 com a Picareta (dano 2) o bloco escuro cai no 3º golpe e a parede roxa no 1º", () => {
    const { cave, p1 } = atBaseEdge();
    p1.points = 6;
    expect(buyItem(cave, "p1", "picareta")).toBe("bought");
    // be21: um bloco por golpe — primeiro a parede roxa da frente, depois o bloco escuro.
    setCell(cave.map, 7, 4, "#");
    attack(cave, "p1", 1000, 0);
    expect(getCell(cave.map, 7, 4)).toBe(".");

    setCell(cave.map, 7, 4, "D");
    for (let hit = 2; hit <= 3; hit++) attack(cave, "p1", hit * 1000, 0);
    expect(getCell(cave.map, 7, 4)).toBe("D");
    attack(cave, "p1", 4000, 0);
    expect(getCell(cave.map, 7, 4)).toBe(".");
  });
});
