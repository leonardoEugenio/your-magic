import { attack } from "@/app/game/cave";
import { dockBattery } from "@/app/game/battery-dock";
import { grabFlag, stepFlags } from "@/app/game/ctf";
import { buildView } from "@/app/game/vision";
import { fKeyAction } from "@/app/lib/f-key";
import { STARTING_PUNCH } from "@/app/types/weapon";
import type { PlayerView } from "@/app/types/cave";
import { place, setup } from "@/test-utils/cave-fixture";
import { inNoMansLand } from "@/test-utils/no-mans-land";

// be44: F pega a bandeira e encaixa a bateria na mineradora.

const battery = () => ({ weapon: { ...STARTING_PUNCH, name: "Bateria", battery: true }, progress: 0, ammo: 0 });

describe("be44 — tecla F na bandeira e na mineradora", () => {
  it("@spec:AC-452 encostar na bandeira inimiga não pega; F pega", () => {
    const { cave, p1 } = setup();
    const flag = cave.map.flags.azul;
    place(p1, flag.x, flag.y);
    stepFlags(cave, 1000);
    expect(cave.flagStates.azul.status).toBe("base");
    expect(p1.carrying).toBeUndefined();

    expect(grabFlag(cave, p1, 1000)).toBe(true);
    expect(cave.flagStates.azul).toEqual({ status: "carried", carrierId: p1.id });
    expect(p1.carrying).toBe("azul");
  });

  it("@spec:AC-452 longe, com a própria bandeira ou já carregando, F não pega", () => {
    const { cave, p1 } = setup();
    const own = cave.map.flags.vermelho;
    place(p1, own.x, own.y);
    expect(grabFlag(cave, p1, 1000)).toBe(false);
    const enemy = cave.map.flags.azul;
    place(p1, enemy.x + 2, enemy.y);
    expect(grabFlag(cave, p1, 1000)).toBe(false);
    expect(cave.flagStates.azul.status).toBe("base");
  });

  it("@spec:AC-453 com a bateria na mochila, F perto do encaixe liga a mineradora e a bateria sai do inventário", () => {
    const { cave, p1 } = inNoMansLand();
    place(p1, 60, 6);
    p1.backpack[3] = battery();
    expect(dockBattery(cave, p1, 1000)).toBe(true);
    expect(cave.miner?.battery).toMatchObject({ team: "vermelho", ownerId: p1.id });
    expect(p1.backpack[3]).toBeNull();
    // Ligada: não há mais o que encaixar.
    p1.slots[2] = battery();
    expect(dockBattery(cave, p1, 2000)).toBe(false);
    expect(p1.slots[2]).not.toBeNull();
  });

  it("@spec:AC-453 o clique com a bateria na mão não encaixa mais", () => {
    const { cave, p1 } = inNoMansLand();
    place(p1, 60, 6);
    p1.slots[1] = battery();
    p1.selectedSlot = 1;
    expect(attack(cave, p1.id, 1000, 0)).toBe("no-weapon");
    expect(cave.miner?.battery).toBeNull();
    expect(p1.slots[1]).not.toBeNull();
  });

  it("@spec:AC-454 a view traz onde está a bandeira e o encaixe ao alcance, e some longe ou sem bateria", () => {
    const flagCave = setup();
    const flag = flagCave.cave.map.flags.azul;
    place(flagCave.p1, flag.x, flag.y);
    expect(buildView(flagCave.cave, flagCave.p1.id, 1000).flagPickup).toEqual(flag);
    place(flagCave.p1, flag.x + 3, flag.y);
    expect(buildView(flagCave.cave, flagCave.p1.id, 1000).flagPickup).toBeUndefined();

    const { cave, p1 } = inNoMansLand();
    place(p1, 60, 6);
    expect(buildView(cave, p1.id, 1000).batteryDock).toBeUndefined();
    p1.slots[4] = battery();
    expect(buildView(cave, p1.id, 1000).batteryDock).toEqual({ x: 60, y: 5 });
  });

  it("@spec:AC-455 a ordem do F: cura, torreta, bandeira, mineradora, loja, armazém, C4", () => {
    const at = { x: 1, y: 1 };
    const view = (extra: Partial<PlayerView>) => extra as PlayerView;
    expect(fKeyAction(view({ healHint: { username: "Ana" }, flagPickup: at, shopNear: true }))).toBe("heal");
    expect(fKeyAction(view({ flagPickup: at, shopNear: true }))).toBe("server");
    expect(fKeyAction(view({ batteryDock: at, warehouse: { near: true } as PlayerView["warehouse"] }))).toBe("server");
    expect(fKeyAction(view({ shopNear: true }))).toBe("shop");
  });
});
