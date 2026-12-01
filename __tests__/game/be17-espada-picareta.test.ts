import { attack, move, spawnPlayer } from "@/app/game/cave";
import { stepDashes } from "@/app/game/dash";
import { buyItem, type ShopItemId } from "@/app/game/shop";
import { getCell, setCell, setup } from "@/test-utils/cave-fixture";

// Jogador do time vermelho em `at`, com o item da loja na mão.
function armed(item: ShopItemId, points: number, at: { x: number; y: number }) {
  const ctx = setup();
  ctx.p1.position = { ...at };
  ctx.p1.exact = { ...at };
  ctx.p1.points = points;
  expect(buyItem(ctx.cave, "p1", item)).toBe("bought");
  ctx.p1.points = 0;
  return ctx;
}

function enemyAt(cave: ReturnType<typeof setup>["cave"], id: string, at: { x: number; y: number }) {
  const enemy = spawnPlayer(cave, id, id, "azul");
  enemy.position = { ...at };
  enemy.exact = { ...at };
  return enemy;
}

// Todo o miolo do mapa vira parede inteira, menos a célula de `at`.
function wallsEverywhere(cave: ReturnType<typeof setup>["cave"], at: { x: number; y: number }) {
  for (let y = 1; y < cave.map.height - 1; y++) {
    for (let x = 1; x < cave.map.width - 1; x++) setCell(cave.map, x, y, "#");
  }
  setCell(cave.map, at.x, at.y, ".");
}

// Corredor livre de `from` até `to` na linha y (mapa inteiro é parede fora das bases).
function corridor(cave: ReturnType<typeof setup>["cave"], y: number, from: number, to: number) {
  for (let x = from; x <= to; x++) setCell(cave.map, x, y, ".");
}

describe("be17 — Espada com faixa de 3", () => {
  it("@spec:AC-190 o dash da Espada fere a célula ao lado da frente e não fere quem está a 2 células", () => {
    const { cave, p1 } = armed("espada", 8, { x: 6, y: 3 });
    corridor(cave, 3, 7, 9);
    const beside = enemyAt(cave, "p2", { x: 9, y: 4 });
    const far = enemyAt(cave, "p3", { x: 9, y: 5 });

    // be22: o dash dura 180 ms e fere o caminho todo; o corredor acaba em x = 9.
    expect(attack(cave, "p1", 1000, 0)).toBe("swung");
    stepDashes(cave, 2000);
    expect(p1.position).toEqual({ x: 9, y: 3 });
    expect(beside.health).toBe(90);
    expect(far.health).toBe(100);
  });

  it("@spec:AC-190 a faixa pega os dois lados e a célula da frente", () => {
    const { cave } = armed("espada", 8, { x: 6, y: 3 });
    corridor(cave, 3, 7, 9);
    const front = enemyAt(cave, "p2", { x: 9, y: 3 });
    const above = enemyAt(cave, "p3", { x: 9, y: 2 });
    const below = enemyAt(cave, "p4", { x: 9, y: 4 });

    attack(cave, "p1", 1000, 0);
    stepDashes(cave, 2000);
    expect([front.health, above.health, below.health]).toEqual([90, 90, 90]);
  });

  it("@spec:AC-191 a Espada racha só a parede da frente e deixa as vizinhas inteiras", () => {
    const { cave, p1 } = armed("espada", 8, { x: 6, y: 3 });
    const width = cave.map.width;

    // be22: o golpe na parede sai quando o dash termina (aqui, no 1º passo: parede colada).
    expect(attack(cave, "p1", 1000, 0)).toBe("swung");
    stepDashes(cave, 2000);
    expect(p1.position).toEqual({ x: 6, y: 3 });
    expect(cave.wallDamage.get(3 * width + 7)).toBe(1);
    expect(cave.wallDamage.has(2 * width + 7)).toBe(false);
    expect(cave.wallDamage.has(4 * width + 7)).toBe(false);
    expect(getCell(cave.map, 7, 2)).toBe("#");
    expect(getCell(cave.map, 7, 4)).toBe("#");
  });
});

describe("be17 — Picareta (be21: um bloco por golpe, dano 2)", () => {
  it("@spec:AC-192 quebra num golpe só a parede da frente", () => {
    const { cave } = armed("picareta", 6, { x: 6, y: 3 });
    wallsEverywhere(cave, { x: 6, y: 3 });
    expect(attack(cave, "p1", 1000, 0)).toBe("broke");
    expect(getCell(cave.map, 7, 3)).toBe(".");
    // As vizinhas ficam inteiras e sem dano.
    for (const { x, y } of [{ x: 8, y: 3 }, { x: 7, y: 4 }, { x: 8, y: 4 }, { x: 7, y: 2 }]) expect(getCell(cave.map, x, y)).toBe("#");
    expect(cave.wallDamage.size).toBe(0);
  });

  it("@spec:AC-192 rocha e bandeira à frente não mudam", () => {
    const { cave, p1 } = armed("picareta", 6, { x: 6, y: 3 });
    wallsEverywhere(cave, { x: 6, y: 3 });
    setCell(cave.map, 7, 3, "X");
    attack(cave, "p1", 1000, 0);
    expect(getCell(cave.map, 7, 3)).toBe("X");
    setCell(cave.map, 7, 3, "b");
    attack(cave, "p1", 2000, 0);
    expect(getCell(cave.map, 7, 3)).toBe("b");
    expect(p1.points).toBe(0);
  });

  it("@spec:AC-193 na diagonal quebra num golpe só o bloco do canto", () => {
    const { cave } = armed("picareta", 6, { x: 6, y: 2 });
    wallsEverywhere(cave, { x: 6, y: 2 });

    attack(cave, "p1", 1000, 45);
    expect(getCell(cave.map, 7, 3)).toBe(".");
    for (const { x, y } of [{ x: 7, y: 2 }, { x: 6, y: 3 }, { x: 8, y: 4 }, { x: 8, y: 3 }]) expect(getCell(cave.map, x, y)).toBe("#");
  });

  it("@spec:AC-194 a Picareta não dá dash: o boneco fica na mesma célula", () => {
    const { cave, p1 } = armed("picareta", 6, { x: 6, y: 3 });
    corridor(cave, 3, 7, 10);

    attack(cave, "p1", 1000, 0);
    expect(p1.position).toEqual({ x: 6, y: 3 });
    expect(p1.exact).toEqual({ x: 6, y: 3 });
    expect(p1.dashes).toBe(0);
  });

  it("@spec:AC-195 a Picareta tira 15 de quem está colado à frente e não quebra parede nesse golpe", () => {
    const { cave } = armed("picareta", 6, { x: 6, y: 3 });
    wallsEverywhere(cave, { x: 6, y: 3 });
    const enemy = enemyAt(cave, "p2", { x: 7, y: 3 });
    setCell(cave.map, 7, 3, ".");

    expect(attack(cave, "p1", 1000, 0)).toBe("swung");
    expect(enemy.health).toBe(85);
    expect(cave.wallDamage.size).toBe(0);
  });

  it("@spec:AC-195 inimigo que não está colado à frente não leva dano", () => {
    const { cave } = armed("picareta", 6, { x: 6, y: 3 });
    wallsEverywhere(cave, { x: 6, y: 3 });
    const enemy = enemyAt(cave, "p2", { x: 8, y: 4 });
    setCell(cave.map, 8, 4, ".");

    expect(attack(cave, "p1", 1000, 0)).toBe("broke"); // be21: dano 2, a parede cai no 1º golpe
    expect(enemy.health).toBe(100);
    expect(getCell(cave.map, 7, 3)).toBe(".");
  });

  it("@spec:AC-196 cada golpe da Picareta dá no máximo 1 ponto de matéria", () => {
    const { cave, p1 } = armed("picareta", 6, { x: 6, y: 3 });
    wallsEverywhere(cave, { x: 6, y: 3 });
    expect(p1.points).toBe(0);

    attack(cave, "p1", 1000, 0);
    expect(p1.points).toBe(1);
  });

  it("andar contra a parede (golpe automático) quebra só a parede da frente", () => {
    const { cave, p1 } = armed("picareta", 6, { x: 6, y: 3 });
    wallsEverywhere(cave, { x: 6, y: 3 });
    p1.facing = "right";

    let hits = 0;
    for (let now = 1000; hits < 1 && now < 6000; now += 100) if (move(cave, "p1", 1, 0, now) === "punched") hits += 1;
    expect(hits).toBe(1);
    expect(getCell(cave.map, 7, 3)).toBe(".");
    expect(getCell(cave.map, 7, 4)).toBe("#");
    expect(p1.points).toBe(1);
  });
});
