import { attack, move, selectSlot, spawnPlayer } from "@/app/game/cave";
import { clearOldExplosions, detonate } from "@/app/game/charge";
import { MINER_CAPACITY, placeBattery, PRODUCE_MS, stepMiner } from "@/app/game/miner";
import { yardAround } from "@/app/game/scrap-yard";
import { stepProjectiles } from "@/app/game/projectile";
import { buyItem } from "@/app/game/shop";
import { normalizeWeapon } from "@/app/game/weapon";
import { punchValues } from "@/app/lib/weapon-schema";
import { STARTING_PUNCH, type CaveMap, type CellChar } from "@/app/types/cave";
import type { Weapon } from "@/app/types/weapon";
import { caveWithoutHouses, getCell, place, setCell } from "@/test-utils/cave-fixture";

// Mapa de 160 × 9 como o do jogo (50 colunas de base de cada lado, terra de
// ninguém no meio), todo livre, com bandeiras em (4,4) e (155,4) e uma
// mineradora em (60,4).
function wideMap(): CaveMap {
  const [width, height] = [160, 9];
  const cells: CellChar[] = [];
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) cells.push(x === 0 || y === 0 || x === width - 1 || y === height - 1 ? "X" : ".");
  }
  cells[4 * width + 4] = "r";
  cells[4 * width + 155] = "b";
  cells[4 * width + 60] = "M";
  const miner = { x: 60, y: 4 };
  return { width, height, cells, flags: { vermelho: { x: 4, y: 4 }, azul: { x: 155, y: 4 } }, miner, yard: yardAround(miner) };
}

// Jogador vermelho em (59,4) olhando para a direita, colado em (60,4):
// a mineradora, ou o bloco `ahead` no lugar dela.
function inNoMansLand(ahead: CellChar = "M") {
  // Sem as casas da fase B: a parede da base (7,4) do AC-212 seria a parede da casa.
  const cave = caveWithoutHouses(wideMap());
  const p1 = spawnPlayer(cave, "p1", "merlin", "vermelho");
  p1.position = { x: 59, y: 4 };
  p1.exact = { x: 59, y: 4 };
  setCell(cave.map, 60, 4, ahead);
  return { cave, p1 };
}

const punches = (cave: ReturnType<typeof inNoMansLand>["cave"], times: number) =>
  Array.from({ length: times }, (_, index) => attack(cave, "p1", (index + 1) * 1000, 0));
const FOUR_CRACKS = ["cracked", "cracked", "cracked", "cracked"];

describe("be19 — bloco escuro e minério da terra de ninguém", () => {
  it("@spec:AC-212 o bloco escuro do meio aguenta 4 socos e o 5º quebra e dá 1 de matéria", () => {
    const { cave, p1 } = inNoMansLand("D");
    expect(punches(cave, 5)).toEqual([...FOUR_CRACKS, "broke"]);
    expect(getCell(cave.map, 60, 4)).toBe(".");
    expect(p1.points).toBe(1);
  });

  it("@spec:AC-212 a Picareta (dano 2) quebra o bloco escuro no 3º golpe e a parede roxa da base no 1º", () => {
    const { cave, p1 } = inNoMansLand("D");
    p1.points = 6;
    expect(buyItem(cave, "p1", "picareta")).toBe("bought");
    for (let hit = 1; hit <= 2; hit++) attack(cave, "p1", hit * 1000, 0);
    expect(getCell(cave.map, 60, 4)).toBe("D");
    attack(cave, "p1", 3000, 0);
    expect(getCell(cave.map, 60, 4)).toBe(".");

    p1.position = p1.exact = { x: 6, y: 4 };
    setCell(cave.map, 7, 4, "#");
    attack(cave, "p1", 6000, 0);
    expect(getCell(cave.map, 7, 4)).toBe(".");
  });

  it("@spec:AC-216 quebrar o minério do meio (5 socos) dá 1 de material industrial e nenhuma matéria", () => {
    const { cave, p1 } = inNoMansLand("i");
    p1.slots[1] = { weapon: { ...p1.slots[0]!.weapon, price: 5 }, progress: 0, ammo: 0 }; // arma em construção
    expect(punches(cave, 5)).toEqual([...FOUR_CRACKS, "broke"]);
    expect(getCell(cave.map, 60, 4)).toBe(".");
    expect(p1.industrial).toBe(1);
    expect(p1.points).toBe(0);
    expect(p1.slots[1]?.progress).toBe(0);
  });
});

describe("be19 — mineradora", () => {
  // Bateria (510de63): a mineradora só produz ligada, 1 minério industrial a cada
  // PRODUCE_MS, guarda até MINER_CAPACITY e entrega a quem está no ferro-velho (8 × 8 em volta dela).
  function withBattery(now: number) {
    const ctx = inNoMansLand();
    place(ctx.p1, 60, 6); // no encaixe da bateria, embaixo da mineradora
    ctx.p1.slots[1] = { weapon: { ...STARTING_PUNCH, name: "Bateria", battery: true }, progress: 0, ammo: 0 };
    expect(placeBattery(ctx.cave, ctx.p1, now)).toBe("placed");
    return ctx;
  }

  it("@spec:AC-220 desligada não produz; ligada, dá 1 minério a cada 5 s a quem está no ferro-velho", () => {
    const { cave, p1 } = inNoMansLand();
    stepMiner(cave, 1000);
    expect(stepMiner(cave, 1000 + 10 * PRODUCE_MS)).toBe(false);
    expect(p1.industrial).toBe(0);

    const on = withBattery(1000);
    stepMiner(on.cave, 1000 + PRODUCE_MS - 1);
    expect(on.p1.industrial).toBe(0);
    stepMiner(on.cave, 1000 + PRODUCE_MS);
    expect(on.p1.industrial).toBe(1);
    stepMiner(on.cave, 1000 + 3 * PRODUCE_MS);
    expect(on.p1.industrial).toBe(3);
  });

  it("@spec:AC-220 sem ninguém no ferro-velho ela guarda no máximo 5", () => {
    const { cave, p1 } = withBattery(1000);
    place(p1, 50, 4); // fora do ferro-velho
    stepMiner(cave, 1000 + 20 * PRODUCE_MS);
    expect(p1.industrial).toBe(0);
    place(p1, 59, 4);
    stepMiner(cave, 1000 + 20 * PRODUCE_MS + 1);
    expect(p1.industrial).toBe(MINER_CAPACITY);
    expect(MINER_CAPACITY).toBe(5);
  });

  it("@spec:AC-220 só quem está no ferro-velho recebe", () => {
    const { cave, p1 } = withBattery(1000);
    const yard = cave.map.yard!;
    place(p1, yard.x - 1, 4); // uma célula fora da área
    stepMiner(cave, 1000 + 5 * PRODUCE_MS);
    expect(p1.industrial).toBe(0);
    place(p1, yard.x, 4); // na borda da área
    stepMiner(cave, 1000 + 5 * PRODUCE_MS + 1);
    expect(p1.industrial).toBe(5);
  });

  it("@spec:AC-221 andar contra a mineradora, socos e Picareta não a quebram e o jogador não atravessa", () => {
    const { cave, p1 } = inNoMansLand();
    for (let step = 0; step < 20; step++) move(cave, "p1", 1, 0, 1000 + step * 100);
    expect(p1.exact.x).toBeLessThan(60);
    punches(cave, 6);
    p1.points = 6;
    expect(buyItem(cave, "p1", "picareta")).toBe("bought");
    for (let hit = 1; hit <= 4; hit++) attack(cave, "p1", 10_000 + hit * 1000, 0);
    expect(getCell(cave.map, 60, 4)).toBe("M");
  });

  it("@spec:AC-221 tiro e C4 não quebram a mineradora", () => {
    const { cave, p1 } = inNoMansLand();
    const explosive = { ...punchValues(), weapon_type: "projetil", damage: 5, explosion_enabled: true, explosion_radius: 2, ammo_capacity: 3 };
    const gun = { ...normalizeWeapon({ ...explosive, name: "Canhão" }), price: 1 } as Weapon;
    p1.slots[1] = { weapon: gun, progress: 1, ammo: 3 };
    p1.slots[2] = { weapon: { ...gun, name: "C4", plantable: true }, progress: 1, ammo: 3 };

    selectSlot(cave, "p1", 1);
    expect(attack(cave, "p1", 1000, 0)).toBe("shot");
    stepProjectiles(cave, 5000);
    selectSlot(cave, "p1", 2);
    expect(attack(cave, "p1", 6000, 0)).toBe("planted");
    detonate(cave, "p1", 6100);
    expect(getCell(cave.map, 60, 4)).toBe("M");
  });
});

describe("be19 — mina terrestre", () => {
  it("@spec:AC-225 quebrar a mina mata quem está a 2 células, poupa quem está a 4 e quebra as paredes do raio sem dar matéria", () => {
    const { cave, p1 } = inNoMansLand("m");
    const near = spawnPlayer(cave, "p2", "morgana", "vermelho"); // do mesmo time: a mina fere todos
    near.position = near.exact = { x: 62, y: 4 };
    const far = spawnPlayer(cave, "p3", "artur", "azul");
    far.position = far.exact = { x: 64, y: 4 };
    const inRadius: [number, number, CellChar][] = [[60, 2, "#"], [61, 5, "D"], [58, 6, "i"]];
    const outside: [number, number, CellChar][] = [[60, 7, "#"], [62, 3, "X"]];
    for (const [x, y, cell] of [...inRadius, ...outside]) setCell(cave.map, x, y, cell);

    expect(punches(cave, 4)).toEqual(FOUR_CRACKS);
    expect(getCell(cave.map, 60, 4)).toBe("m");
    attack(cave, "p1", 5000, 0);

    expect(getCell(cave.map, 60, 4)).toBe(".");
    // Morreram e ficam na lápide onde caíram (tela de morte, e92d4cc).
    expect([p1.dead?.cause, near.dead?.cause]).toEqual([{ how: "mine" }, { how: "mine" }]);
    expect([p1.position, near.position]).toEqual([{ x: 59, y: 4 }, { x: 62, y: 4 }]);
    expect(far.health).toBe(100);
    expect(far.position).toEqual({ x: 64, y: 4 });
    for (const [x, y] of inRadius) expect(getCell(cave.map, x, y)).toBe(".");
    for (const [x, y, cell] of outside) expect(getCell(cave.map, x, y)).toBe(cell);
    for (const player of [p1, near, far]) expect([player.points, player.industrial]).toEqual([0, 0]);
  });

  it("@spec:AC-225 a explosão da mina entra na lista de explosões da tela e ganha a hora no próximo tique", () => {
    const { cave } = inNoMansLand("m");
    punches(cave, 5);
    expect(cave.explosions).toHaveLength(1);
    expect(cave.explosions[0]).toMatchObject({ position: { x: 60, y: 4 }, radius: 2 });

    expect(clearOldExplosions(cave, 6000)).toBe(false);
    expect(cave.explosions[0].at).toBe(6000);
    expect(clearOldExplosions(cave, 7000)).toBe(true);
    expect(cave.explosions).toHaveLength(0);
  });
});
