import { detonate } from "@/app/game/charge";
import { buildHouses } from "@/app/game/house";
import { shopItem } from "@/app/game/shop";
import { dismantle, hitStructure, structureAt } from "@/app/game/structures";
import { spawnPlayer } from "@/app/game/cave";
import { STRUCTURES } from "@/app/types/structure";
import { place, setup } from "@/test-utils/cave-fixture";

const C4 = shopItem("c4").weapon;
// Dano que derruba qualquer construção de uma vez.
const HUGE = 10_000;

// Casas de verdade: a azul vai de (11,1) a (17,7), escada em (16,6).
function withHouses() {
  const ctx = setup();
  buildHouses(ctx.cave);
  const blue = ctx.cave.houses.find((house) => house.team === "azul")!;
  const last = blue.x + blue.size - 1;
  const bottom = blue.y + blue.size - 1;
  const corners = [
    { x: blue.x, y: blue.y },
    { x: last, y: blue.y },
    { x: blue.x, y: bottom },
    { x: last, y: bottom },
  ];
  return { ...ctx, blue, corners };
}

describe("be33 — quinas e escada indestrutíveis", () => {
  it("@spec:AC-331 as quinas da casa não quebram", () => {
    const { cave, blue, corners } = withHouses();
    // 2 C4 dentro do cômodo, colados (na diagonal) a cada quina, explodidos várias vezes.
    for (let round = 0; round < 5; round++) {
      for (const corner of corners) {
        const x = corner.x === blue.x ? corner.x + 1 : corner.x - 1;
        const y = corner.y === blue.y ? corner.y + 1 : corner.y - 1;
        cave.charges.push({ id: 80_000 + round * 10, ownerId: "p1", position: { x, y }, weapon: C4 });
        cave.charges.push({ id: 80_001 + round * 10, ownerId: "p1", position: { x, y }, weapon: C4 });
      }
      detonate(cave, "p1", 1000 * (round + 1));
    }
    for (const { x, y } of corners) {
      hitStructure(cave, cave.players.get("p1"), x, y, HUGE);
      expect(structureAt(cave, x, y)).toMatchObject({ type: "parede_casa", health: STRUCTURES.parede_casa.health });
    }
  });

  it("@spec:AC-332 a escada da casa não quebra", () => {
    const { cave, blue, p1 } = withHouses();
    hitStructure(cave, p1, blue.stairs.x, blue.stairs.y, HUGE);
    expect(structureAt(cave, blue.stairs.x, blue.stairs.y)).toMatchObject({ type: "escada", health: STRUCTURES.escada.health });
  });

  it("@spec:AC-333 o resto da parede da casa continua quebrando", () => {
    const { cave, blue, p1 } = withHouses();
    hitStructure(cave, p1, blue.x + 1, blue.y, HUGE);
    expect(structureAt(cave, blue.x + 1, blue.y)).toBeUndefined();
    expect(structureAt(cave, blue.x, blue.y)?.type).toBe("parede_casa");
  });

  it("@spec:AC-334 o próprio time não desmonta quinas nem escada", () => {
    const { cave, blue } = withHouses();
    const defender = spawnPlayer(cave, "p2", "morgana", "azul");
    place(defender, blue.x + 1, blue.y + 1);
    const before = defender.points;
    expect(dismantle(cave, "p2", blue.x, blue.y)).toBe("indestructible");
    place(defender, blue.stairs.x - 1, blue.stairs.y);
    expect(dismantle(cave, "p2", blue.stairs.x, blue.stairs.y)).toBe("indestructible");
    expect(structureAt(cave, blue.x, blue.y)?.type).toBe("parede_casa");
    expect(structureAt(cave, blue.stairs.x, blue.stairs.y)?.type).toBe("escada");
    expect(defender.points).toBe(before);
  });
});
