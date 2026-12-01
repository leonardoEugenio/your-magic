import { attack } from "@/app/game/cave";
import { buildView } from "@/app/game/vision";
import { VIEW_HEIGHT, VIEW_WIDTH } from "@/app/types/cave";
import { setCell, setup } from "@/test-utils/cave-fixture";

const CENTER = { x: Math.floor(VIEW_WIDTH / 2), y: Math.floor(VIEW_HEIGHT / 2) };

describe("parede rachada na view", () => {
  it("@spec:AC-118 quem enxerga a parede rachada recebe a rachadura, na posição da janela", () => {
    const { cave, p1 } = setup();
    p1.position = { x: 2, y: 2 };
    p1.facing = "up";
    setCell(cave.map, 2, 1, "#");
    expect(buildView(cave, "p1").cracks).toEqual([]); // parede inteira não aparece

    expect(attack(cave, "p1", 1000)).toBe("cracked");
    expect(buildView(cave, "p1").cracks).toEqual([{ x: CENTER.x, y: CENTER.y - 1, stage: 2 }]); // parede roxa: 1 de 2 de vida = estágio 2 (be27)

    // Atrás de paredes, fora da vista, a rachadura não chega.
    p1.position = { x: 15, y: 6 };
    expect(buildView(cave, "p1").cracks).toEqual([]);

    // Quebrou: some da lista.
    p1.position = { x: 2, y: 2 };
    attack(cave, "p1", 2000);
    expect(buildView(cave, "p1").cracks).toEqual([]);
  });
});
