import { spawnPlayer } from "@/app/game/cave";
import { placeBattery } from "@/app/game/miner";
import { drainSounds, soundsHeardBy } from "@/app/game/sound";
import { MINE_BEEP_RANGE } from "@/app/game/step-sounds";
import { build } from "@/app/game/structures";
import { MOVE_STEP_MS } from "@/app/game/body";
import { STARTING_PUNCH, type Cave } from "@/app/types/cave";
import { place, setCell, setup, step, walkCell, type StepDirection } from "@/test-utils/cave-fixture";
import { inNoMansLand } from "@/test-utils/no-mans-land";

const keys = (cave: Cave) => (cave.sounds ?? []).map((sound) => sound.key);

// Anda `cells` células numa direção e devolve os sons registrados no caminho.
// be41: andar também faz passo a cada célula; aqui só interessam porta e bip, então o passo sai da lista.
let clock = 1000;
function walk(cave: Cave, id: string, direction: StepDirection, cells: number) {
  for (let i = 0; i < cells; i++) {
    walkCell(cave, id, direction, clock);
    clock += 4 * MOVE_STEP_MS;
  }
  return drainSounds(cave).filter((sound) => sound.key !== "passo");
}

describe("be34 — construção e porta", () => {
  it("@spec:AC-335 construir um muro aceito registra construcao-colocada na célula; recusado não registra", () => {
    const { cave, p1 } = setup();
    place(p1, 4, 3);
    p1.points = 100;
    expect(build(cave, "p1", "muro", 3, 2)).toBe("built");
    expect(cave.sounds).toEqual([expect.objectContaining({ key: "construcao-colocada", position: { x: 3, y: 2 } })]);

    drainSounds(cave);
    p1.points = 0;
    expect(build(cave, "p1", "muro", 5, 2)).toBe("no-matter");
    expect(build(cave, "p1", "portao", 3, 2)).not.toBe("built"); // ocupado
    expect(keys(cave)).toEqual([]);
  });

  it("@spec:AC-336 entrar na porta registra porta-abre, andar dentro dela nada e sair registra porta-fecha, na célula da porta", () => {
    const { cave, p1 } = inNoMansLand();
    cave.structures.set(4 * cave.map.width + 20, { type: "portao", team: "vermelho", health: 200, ownerId: "p1" });
    place(p1, 18, 4);

    expect(walk(cave, "p1", "right", 1).map((s) => s.key)).toEqual([]); // 18 → 19
    const entrando = walk(cave, "p1", "right", 1); // 19 → 20
    expect(entrando).toEqual([expect.objectContaining({ key: "porta-abre", position: { x: 20, y: 4 } })]);
    expect(p1.position).toEqual({ x: 20, y: 4 });

    // Passos dentro da mesma célula da porta (um quarto de célula para cima e de volta): nada.
    step(cave, "p1", "up", clock);
    step(cave, "p1", "down", clock + MOVE_STEP_MS);
    clock += 2 * MOVE_STEP_MS;
    expect(p1.position).toEqual({ x: 20, y: 4 });
    expect(keys(cave).filter((key) => key.startsWith("porta"))).toHaveLength(0);
    drainSounds(cave);

    const saindo = walk(cave, "p1", "right", 1); // 20 → 21
    expect(saindo.filter((s) => s.key.startsWith("porta"))).toEqual([expect.objectContaining({ key: "porta-fecha", position: { x: 20, y: 4 } })]);
  });
});

describe("be34 — partida da mineradora", () => {
  it("@spec:AC-337 encaixar a bateria registra mineradora-liga na mineradora, ouvida até 50 células; recusado não registra", () => {
    const { cave, p1 } = inNoMansLand();
    place(p1, 60, 6);
    p1.slots[1] = { weapon: { ...STARTING_PUNCH, name: "Bateria", battery: true }, progress: 0, ammo: 0 };
    expect(placeBattery(cave, p1, 1000)).toBe("placed");
    const eventos = drainSounds(cave);
    expect(eventos).toEqual([expect.objectContaining({ key: "mineradora-liga", position: cave.miner?.position })]);

    const { x, y } = cave.miner!.position;
    expect(soundsHeardBy(eventos, { x: x + 49, y }).map((s) => s.key)).toEqual(["mineradora-liga"]);
    expect(soundsHeardBy(eventos, { x: x + 50, y })).toEqual([]);

    // Já tem bateria: recusado, sem som.
    expect(placeBattery(cave, p1, 2000)).toBe("busy");
    expect(keys(cave)).toEqual([]);
  });
});

describe("be34 — bip da mina", () => {
  it("@spec:AC-340 chegar a menos de 10 células da mina toca o bip uma vez, só para quem chegou; sair e voltar toca de novo", () => {
    const { cave, p1 } = inNoMansLand();
    setCell(cave.map, 40, 4, "m");
    const p2 = spawnPlayer(cave, "p2", "outro", "azul");
    place(p2, 36, 4); // já está perto, parado
    place(p1, 25, 4);
    expect(MINE_BEEP_RANGE).toBe(10);

    expect(walk(cave, "p1", "right", 5).map((s) => s.key)).toEqual([]); // até 30: distância 10, ainda não
    const chegando = walk(cave, "p1", "right", 1); // 31: 9 células
    expect(chegando.map((s) => s.key)).toEqual(["bip-mina"]);
    expect(chegando[0]).toMatchObject({ position: { x: 40, y: 4 }, listenerId: "p1" });
    expect(soundsHeardBy(chegando, p1.exact, "p1").map((s) => s.key)).toEqual(["bip-mina"]);
    expect(soundsHeardBy(chegando, p2.exact, "p2")).toEqual([]);

    expect(walk(cave, "p1", "right", 3).map((s) => s.key)).toEqual([]); // continua perto: nada
    expect(walk(cave, "p1", "left", 5).map((s) => s.key)).toEqual([]); // volta para 29: fora do raio
    expect(walk(cave, "p1", "right", 2).map((s) => s.key)).toEqual(["bip-mina"]); // 31 de novo
  });
});
