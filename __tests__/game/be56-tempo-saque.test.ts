import { spawnPlayer } from "@/app/game/cave";
import { LOOT_MS, startLooting } from "@/app/game/grave";
import { damagePlayer } from "@/app/game/health";
import { buildView } from "@/app/game/vision";
import { place, setup } from "@/test-utils/cave-fixture";

// be56: o tempo do saque vai à tela em segundos inteiros (T-205).

describe("be56 tempo do saque em segundos", () => {
  it("@spec:AC-538 duas telas no mesmo segundo trazem o mesmo tempo restante", () => {
    const { cave, p1 } = setup();
    place(p1, 3, 3);
    const victim = spawnPlayer(cave, "p2", "morgana", "azul");
    place(victim, 4, 3);
    victim.points = 10; // sem nada, não há o que saquear
    damagePlayer(cave, p1, victim, 500, { how: "weapon", weapon: "Espada" });
    expect(startLooting(cave, p1, 0)).toBe(true);
    const remainingAt = (now: number) => buildView(cave, "p1", now).lootHint?.remainingMs;

    expect([remainingAt(1), remainingAt(999)]).toEqual([3000, 3000]);
    expect([remainingAt(LOOT_MS - 1999), remainingAt(LOOT_MS - 1001)]).toEqual([2000, 2000]);
    expect([remainingAt(LOOT_MS - 999), remainingAt(LOOT_MS - 1)]).toEqual([1000, 1000]);
  });
});
