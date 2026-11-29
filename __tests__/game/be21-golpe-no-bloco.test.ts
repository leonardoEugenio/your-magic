import { attack, move } from "@/app/game/cave";
import { buildView } from "@/app/game/vision";
import { setCell, setup } from "@/test-utils/cave-fixture";

describe("direção do golpe (be21)", () => {
  it("@spec:AC-236 o golpe automático guarda a direção do bloco, mesmo com a mira para outro lado", () => {
    const { cave, p1 } = setup();
    // (2,2) com parede logo acima; a mira aponta para a direita.
    p1.position = { x: 2, y: 2 };
    p1.exact = { x: 2, y: 2 };
    setCell(cave.map, 2, 1, "#");
    p1.aimAngle = 0;
    p1.lookAngle = 0;

    expect(move(cave, "p1", 0, -1, 1000)).toBe("punched");
    expect(p1.hitAngle).toBe(-90);
    expect(buildView(cave, "p1").self.hitAngle).toBe(-90);
  });

  it("@spec:AC-236 o ataque guarda a direção da mira e ela chega a quem vê o boneco", () => {
    const { cave, p1 } = setup();
    expect(attack(cave, "p1", 1000, 135)).not.toBe("too-soon");
    expect(p1.hitAngle).toBe(135);
    expect(buildView(cave, "p1").self.hitAngle).toBe(135);
  });
});
