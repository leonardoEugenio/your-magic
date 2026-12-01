import { attack, spawnPlayer } from "@/app/game/cave";
import { clearOldExplosions } from "@/app/game/charge";
import { buyItem } from "@/app/game/shop";
import type { CellChar } from "@/app/types/cave";
import { getCell, setCell } from "@/test-utils/cave-fixture";
import { FOUR_CRACKS, inNoMansLand, punches } from "@/test-utils/no-mans-land";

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
