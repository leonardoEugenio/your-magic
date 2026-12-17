import { newTurret } from "@/app/game/turret-catalog";
import { turretReloadView } from "@/app/game/turret";
import { newWarehouse, warehouseView } from "@/app/game/warehouse";
import { place, setup } from "@/test-utils/cave-fixture";

// be44: a view diz onde ficam o armazém e a torreta, para o balão de ajuda ficar em cima deles.

describe("be44 — posição do armazém e da torreta na view", () => {
  it("@spec:AC-440 o armazém do time traz a célula do mapa onde ele está", () => {
    const { cave, p1 } = setup();
    const flag = cave.map.flags.vermelho;
    cave.warehouses.vermelho = newWarehouse({ x: flag.x + 1, y: flag.y });
    place(p1, flag.x, flag.y);
    expect(warehouseView(cave, p1)?.at).toEqual({ x: flag.x + 1, y: flag.y });
  });

  it("@spec:AC-440 o convite de recarga traz a célula da torreta do time mais perto", () => {
    const { cave, p1 } = setup();
    place(p1, 5, 3);
    cave.structures.set(3 * cave.map.width + 4, { type: "torreta", team: "vermelho", health: 200, ownerId: "p1", turret: newTurret("torreta", "vermelho") });
    expect(turretReloadView(cave, p1)?.at).toEqual({ x: 4, y: 3 });
  });
});
