import { switchTeam } from "@/app/game/cave";
import { wallHealthAt } from "@/app/game/blocks";
import { buildView } from "@/app/game/vision";
import { DARK_WALL_HEALTH } from "@/app/types/cave";
import { setCell, setup } from "@/test-utils/cave-fixture";

describe("view da be19", () => {
  it("@spec:AC-224 a mina chega ao jogador como bloco escuro, com a mesma vida", () => {
    const { cave, p1 } = setup();
    p1.position = { x: 2, y: 2 };
    setCell(cave.map, 3, 2, "m");
    setCell(cave.map, 2, 3, "D");
    const view = buildView(cave, "p1");
    expect(view.rows[2 - view.origin.y][3 - view.origin.x]).toBe("D");
    expect(view.sightRows[2][3]).toBe("D");
    expect(view.rows.join("")).not.toContain("m");
    expect(view.sightRows.join("")).not.toContain("m");
    expect(wallHealthAt(cave.map, 3, 2)).toBe(DARK_WALL_HEALTH);
    expect(wallHealthAt(cave.map, 3, 2)).toBe(wallHealthAt(cave.map, 2, 3));
  });

  it("@spec:AC-217 a view leva o saldo industrial, que sobrevive à troca de time", () => {
    const { cave, p1 } = setup();
    p1.industrial = 3;
    expect(buildView(cave, "p1").industrial).toBe(3);
    switchTeam(cave, "p1", "azul");
    expect(buildView(cave, "p1").industrial).toBe(3);
  });
});
