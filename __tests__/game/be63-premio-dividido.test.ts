import { BATTERY_MS, GRACE_MS, minerReload, placeBattery, RELOAD_MS, stepMiner } from "@/app/game/miner";
import { noticeMessage } from "@/app/lib/notice-info";
import { place } from "@/test-utils/cave-fixture";
import { codes, kill, started, T0 } from "@/test-utils/miner-event";

// p1 (vermelho) encaixou a bateria e está no círculo; p2 é aliado e p3 inimigo, longe dele.

describe("be63 — prêmio da mineradora dividido pelo tempo no círculo", () => {
  it("@spec:AC-573 cada um recebe pelo tempo que ficou no círculo", () => {
    const { cave, p1, p2 } = started();
    stepMiner(cave, T0 + 15_000);
    place(p2, 59, 4); // só os últimos 15 s
    stepMiner(cave, T0 + BATTERY_MS);
    expect([p1.industrial, p2.industrial]).toEqual([40, 20]);
    expect(cave.miner?.battery).toBeNull();
  });

  it("@spec:AC-573 os materiais seguem a mesma divisão e o atraso do servidor não conta", () => {
    const { cave, p1, p2 } = started();
    const before = [p1.points, p2.points];
    stepMiner(cave, T0 + 15_000);
    place(p2, 59, 4);
    stepMiner(cave, T0 + BATTERY_MS + 5_000);
    expect([p1.points - before[0], p2.points - before[1]]).toEqual([106, 53]);
  });

  it("@spec:AC-574 no 1 x 1 o inimigo não ganha nada", () => {
    const { cave, p1, p3 } = started();
    place(p3, 62, 4);
    const before = p3.points;
    stepMiner(cave, T0 + BATTERY_MS);
    expect([p1.industrial, p3.industrial, p3.points - before]).toEqual([60, 0, 0]);
  });

  it("@spec:AC-574 em vantagem de número o inimigo recebe por fora, com 50% a menos", () => {
    const { cave, p1, p2, p3 } = started();
    place(p3, 62, 4);
    p2.team = "azul";
    place(p2, 59, 4);
    const before = [p1.points, p3.points];
    stepMiner(cave, T0 + BATTERY_MS);
    expect([p1.industrial, p2.industrial, p3.industrial]).toEqual([60, 10, 10]);
    expect([p1.points - before[0], p3.points - before[1]]).toEqual([160, 26]);
  });

  it("@spec:AC-575 quem morreu mantém o tempo que já tinha; quem saiu da sala fica fora da conta", () => {
    const dead = started();
    place(dead.p2, 59, 4);
    stepMiner(dead.cave, T0 + 15_000);
    kill(dead.p1);
    stepMiner(dead.cave, T0 + BATTERY_MS);
    expect([dead.p1.industrial, dead.p2.industrial]).toEqual([20, 40]);

    const left = started();
    place(left.p2, 59, 4);
    stepMiner(left.cave, T0 + 15_000);
    left.cave.players.delete("p1");
    stepMiner(left.cave, T0 + BATTERY_MS);
    expect([left.p1.industrial, left.p2.industrial]).toEqual([0, 60]);
  });

  it("@spec:AC-576 círculo vazio perde a missão; inimigo sozinho no fim leva só ele, mesmo com o time tendo estado lá", () => {
    const empty = started();
    place(empty.p3, 62, 4);
    stepMiner(empty.cave, T0 + 10_000);
    place(empty.p3, 80, 4);
    kill(empty.p1);
    stepMiner(empty.cave, T0 + 11_000);
    stepMiner(empty.cave, T0 + 11_000 + GRACE_MS);
    expect(empty.cave.miner?.battery).toBeNull();
    expect([empty.p1.industrial, empty.p3.industrial]).toEqual([0, 0]);

    const taken = started();
    place(taken.p3, 62, 4);
    stepMiner(taken.cave, T0 + 15_000);
    place(taken.p1, 40, 4);
    stepMiner(taken.cave, T0 + BATTERY_MS);
    expect([taken.p1.industrial, taken.p3.industrial]).toEqual([0, 30]);
  });

  it("@spec:AC-577 ao terminar o tempo, todos recebem o saldo: o seu e o de cada participante", () => {
    const { cave, p3 } = started();
    place(p3, 62, 4);
    cave.notices = [];
    stepMiner(cave, T0 + BATTERY_MS);
    expect(codes(cave)).toEqual(["p1", "p2", "p3"].map((playerId) => ({ code: "MINER_DONE", playerId })));
    const [own, outside, enemy] = cave.notices;
    expect(noticeMessage(own.code, own.balance)).toContain("Você ganhou 60 de industrial e 160 materiais.");
    expect(noticeMessage(outside.code, outside.balance)).toContain("Você ganhou 0 de industrial e 0 materiais.");
    expect(enemy.balance?.own).toEqual({ industrial: 0, points: 0 });
    expect(enemy.balance?.shares).toEqual([{ username: "merlin", team: "vermelho", industrial: 60, points: 160 }]);
  });

  it("@spec:AC-579 depois da extração a mineradora espera 10 s antes de aceitar outra bateria", () => {
    const { cave, p1 } = started();
    const end = T0 + BATTERY_MS;
    stepMiner(cave, end);
    expect(RELOAD_MS).toBe(10_000);
    expect(minerReload(cave)).toEqual({ remainingMs: 10_000, totalMs: 10_000 });
    place(p1, 60, 6);
    expect(placeBattery(cave, p1, end + RELOAD_MS - 1)).toBe("reloading");
    expect(stepMiner(cave, end + RELOAD_MS)).toBe(true);
    expect(minerReload(cave)).toBeUndefined();
    expect(placeBattery(cave, p1, end + RELOAD_MS)).toBe("placed");
  });
});
