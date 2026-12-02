import { spawnPlayer } from "@/app/game/cave";
import { BATTERY_MS, CIRCLE_RADIUS, GRACE_MS, minerTimer, placeBattery, REWARD, stepMiner } from "@/app/game/miner";
import { buildView } from "@/app/game/vision";
import { NOTICE_INFO } from "@/app/lib/notice-info";
import { place } from "@/test-utils/cave-fixture";
import { codes, kill, started, T0 } from "@/test-utils/miner-event";
import { inNoMansLand } from "@/test-utils/no-mans-land";

// Mineradora em (60,4)–(61,5): o meio dela (centro do círculo) é (60,5; 4,5), raio de 4 células.

describe("be51 — evento de permanência da mineradora", () => {
  it("@spec:AC-494 encaixar a bateria liga por 30 s com quem encaixou no controle, e ninguém ganha nada antes do fim", () => {
    const { cave, p1, p2 } = started();
    expect(cave.miner?.battery).toMatchObject({ team: "vermelho", holderId: "p1", endsAt: T0 + 30_000 });
    expect(minerTimer(cave, T0)).toEqual({ team: "vermelho", remainingMs: 30_000, totalMs: 30_000 });
    place(p2, 59, 4); // aliado também no círculo
    for (let t = T0; t < T0 + BATTERY_MS; t += 1000) stepMiner(cave, t);
    expect(p1.industrial).toBe(0);
    expect(p2.industrial).toBe(0);
    expect(cave.miner?.battery).not.toBeNull();
  });

  it("@spec:AC-495 no fim, quem está no controle ganha 100 de industrial e 200 materiais e a mineradora desliga", () => {
    const { cave, p1, p2, p3 } = started();
    place(p2, 59, 4);
    place(p3, 62, 4);
    const points = { p1: p1.points, p2: p2.points, p3: p3.points };
    cave.notices = [];
    expect(stepMiner(cave, T0 + BATTERY_MS)).toBe(true);
    expect(REWARD).toEqual({ industrial: 100, points: 200 });
    expect(p1.industrial).toBe(100);
    expect(p1.points).toBe(points.p1 + 200);
    expect([p2.industrial, p2.points, p3.industrial, p3.points]).toEqual([0, points.p2, 0, points.p3]);
    expect(cave.miner?.battery).toBeNull();
    expect(codes(cave)).toEqual([{ code: "MINER_DONE", playerId: "p1" }]);
    expect(NOTICE_INFO.MINER_DONE.title).toBe("Missão cumprida!");
  });

  it("@spec:AC-496 ligada, a view da mineradora traz o círculo (meio da mineradora, raio 4); desligada, não", () => {
    const { cave, p3 } = started();
    place(p3, 62, 4); // o inimigo também vê o círculo
    expect(CIRCLE_RADIUS).toBe(4);
    expect(buildView(cave, "p3", T0).miner?.circle).toEqual({ x: 60.5, y: 4.5, radius: 4 });
    expect(buildView(cave, "p1", T0).miner?.circle).toEqual({ x: 60.5, y: 4.5, radius: 4 });
    const off = inNoMansLand();
    expect(buildView(off.cave, "p1", T0).miner?.circle).toBeUndefined();
  });

  it("@spec:AC-497 o do controle morre (ou sai) com aliado no círculo: o aliado assume e recebe o aviso", () => {
    const { cave, p1, p2 } = started();
    place(p2, 59, 4);
    stepMiner(cave, T0 + 1000);
    cave.notices = [];
    kill(p1);
    expect(stepMiner(cave, T0 + 2000)).toBe(true);
    expect(cave.miner?.battery?.holderId).toBe("p2");
    expect(cave.miner?.battery?.graceUntil).toBeUndefined();
    expect(codes(cave)).toEqual([{ code: "MINER_HOLDER", playerId: "p2" }]);
    stepMiner(cave, T0 + BATTERY_MS);
    expect(p2.industrial).toBe(100);
    expect(p1.industrial).toBe(0);

    // Sair do círculo vivo também passa o controle.
    const walk = started();
    place(walk.p2, 59, 4);
    stepMiner(walk.cave, T0 + 1000);
    place(walk.p1, 66, 4); // a 5,5 células do meio
    stepMiner(walk.cave, T0 + 2000);
    expect(walk.cave.miner?.battery?.holderId).toBe("p2");
  });

  it("@spec:AC-498 inimigo no círculo não pega o controle nem o prêmio", () => {
    const { cave, p1, p3 } = started();
    place(p3, 62, 4);
    kill(p1);
    stepMiner(cave, T0 + 1000);
    expect(cave.miner?.battery?.holderId).toBe("p1");
    expect(cave.miner?.battery?.graceUntil).toBe(T0 + 1000 + GRACE_MS);
    stepMiner(cave, T0 + 1000 + GRACE_MS);
    expect(p3.industrial).toBe(0);
    expect(cave.miner?.battery).toBeNull();
  });

  it("@spec:AC-499 sem ninguém do time no círculo, um aliado que entra antes de 3 s retoma e os 30 s seguem", () => {
    const { cave, p1, p2 } = started();
    place(p1, 70, 4); // saiu
    stepMiner(cave, T0 + 5000);
    expect(GRACE_MS).toBe(3000);
    expect(cave.miner?.battery?.graceUntil).toBe(T0 + 8000);
    place(p2, 59, 4);
    cave.notices = [];
    expect(stepMiner(cave, T0 + 7900)).toBe(true);
    expect(cave.miner?.battery).toMatchObject({ holderId: "p2", endsAt: T0 + 30_000 });
    expect(cave.miner?.battery?.graceUntil).toBeUndefined();
    expect(codes(cave)).toEqual([{ code: "MINER_HOLDER", playerId: "p2" }]);

    // Quem estava no controle também pode voltar.
    const back = started();
    place(back.p1, 70, 4);
    stepMiner(back.cave, T0 + 1000);
    place(back.p1, 60, 6);
    stepMiner(back.cave, T0 + 2000);
    expect(back.cave.miner?.battery?.holderId).toBe("p1");
    expect(back.cave.miner?.battery?.graceUntil).toBeUndefined();
  });

  it("@spec:AC-500 passados 3 s sem ninguém do time, a missão é perdida e só outra bateria liga de novo", () => {
    const { cave, p1 } = started();
    kill(p1);
    stepMiner(cave, T0 + 1000);
    cave.notices = [];
    stepMiner(cave, T0 + 1000 + GRACE_MS - 1);
    expect(cave.miner?.battery).not.toBeNull();
    expect(stepMiner(cave, T0 + 1000 + GRACE_MS)).toBe(true);
    expect(cave.miner?.battery).toBeNull();
    expect(p1.industrial).toBe(0);
    expect(codes(cave)).toEqual([{ code: "MINER_LOST", team: "vermelho" }]);
    expect(NOTICE_INFO.MINER_LOST.message).toMatch(/bateria nova/);
    // A bateria foi gasta: ligar de novo pede outra (a mineradora aceita um encaixe novo).
    const fresh = spawnPlayer(cave, "p4", "caio", "vermelho");
    place(fresh, 60, 6);
    expect(placeBattery(cave, fresh, T0 + 10_000)).toBe("placed");

    // Os 30 s acabam no meio do prazo, sem ninguém: perdida também.
    const late = started();
    place(late.p1, 70, 4);
    stepMiner(late.cave, T0 + BATTERY_MS - 1000);
    stepMiner(late.cave, T0 + BATTERY_MS);
    expect(late.cave.miner?.battery).toBeNull();
    expect(late.p1.industrial).toBe(0);
  });

});
