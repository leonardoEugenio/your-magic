import { placeBattery, stepMiner } from "@/app/game/miner";
import { buildView } from "@/app/game/vision";
import { NOTICE_INFO } from "@/app/lib/notice-info";
import { place } from "@/test-utils/cave-fixture";
import { codes, started, T0 } from "@/test-utils/miner-event";
import { inNoMansLand } from "@/test-utils/no-mans-land";

describe("be51 — avisos do evento da mineradora", () => {
  it("@spec:AC-501 ao ligar, o time recebe o aviso que explica o evento e o inimigo o alerta", () => {
    const { cave, p1 } = inNoMansLand();
    place(p1, 60, 6);
    placeBattery(cave, p1, T0);
    expect(codes(cave)).toEqual([
      { code: "MINER_ON_OWN", team: "vermelho" },
      { code: "MINER_ON_ENEMY", team: "azul" },
    ]);
    expect(NOTICE_INFO.MINER_ON_OWN.title).toBe("Evento da mineradora");
    expect(NOTICE_INFO.MINER_ON_OWN.message).toBe("Fique 30 segundos no círculo azul. O prêmio de 60 de industrial e 160 materiais é dividido pelo tempo de cada um no círculo.");
    expect(NOTICE_INFO.MINER_ON_ENEMY.message).toMatch(/círculo azul/);
  });

  it("@spec:AC-502 fora do círculo, a view do time da bateria traz o contador dos 3 s; a do inimigo, não", () => {
    const { cave, p1, p3 } = started();
    expect(buildView(cave, "p1", T0).minerGrace).toBeUndefined();
    place(p1, 70, 4);
    stepMiner(cave, T0 + 1000);
    expect(buildView(cave, "p1", T0 + 1000).minerGrace).toEqual({ remainingMs: 3000, totalMs: 3000 });
    expect(buildView(cave, "p1", T0 + 1000).miner?.grace ?? true).toBe(true);
    stepMiner(cave, T0 + 2200);
    expect(buildView(cave, "p1", T0 + 2200).minerGrace?.remainingMs).toBe(2000);
    place(p3, 80, 4);
    expect(buildView(cave, "p3", T0 + 2200).minerGrace).toBeUndefined();
  });
});
