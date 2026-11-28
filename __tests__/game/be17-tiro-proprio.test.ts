import { attack, spawnPlayer } from "@/app/game/cave";
import { buyItem } from "@/app/game/shop";
import { buildView } from "@/app/game/vision";
import { setup } from "@/test-utils/cave-fixture";

describe("be17 — o próprio tiro nunca some na sombra", () => {
  it("@spec:AC-206 quem atirou vê a própria bala numa célula escondida; outro jogador no mesmo lugar, não", () => {
    const { cave, p1 } = setup();
    // Base vermelha aberta de x 2 a 6; a parede em x = 7 esconde o que vem depois.
    p1.position = { x: 4, y: 4 };
    p1.exact = { x: 4, y: 4 };
    p1.points = 14;
    expect(buyItem(cave, "p1", "pistola")).toBe("bought");
    const ally = spawnPlayer(cave, "p2", "aliado", "vermelho");
    ally.position = { x: 4, y: 3 };
    ally.exact = { x: 4, y: 3 };

    expect(attack(cave, "p1", 1000, 0)).toBe("shot");
    expect(cave.projectiles).toHaveLength(1);
    // A bala atrás da parede, em (9,4): fora da visão dos dois.
    cave.projectiles[0].position = { x: 9, y: 4 };

    const mine = buildView(cave, "p1");
    const cellX = 9 - mine.origin.x;
    const cellY = 4 - mine.origin.y;
    expect(mine.rows[cellY][cellX]).toBe(" ");
    expect(mine.projectiles).toHaveLength(1);
    expect(mine.projectiles[0]).toMatchObject({ x: cellX, y: cellY });

    expect(buildView(cave, "p2").projectiles).toHaveLength(0);
  });
});
