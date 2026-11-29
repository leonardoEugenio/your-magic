import { attack, move, spawnPlayer } from "@/app/game/cave";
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

function square(x0: number, x1: number, y0: number, y1: number) {
  const cells: { x: number; y: number }[] = [];
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) cells.push({ x, y });
  return cells;
}

describe("be17 — Espada com faixa de 3", () => {
  it("@spec:AC-190 o dash da Espada fere a célula ao lado da frente e não fere quem está a 2 células", () => {
    const { cave, p1 } = armed("espada", 8, { x: 6, y: 3 });
    corridor(cave, 3, 7, 9);
    const beside = enemyAt(cave, "p2", { x: 9, y: 4 });
    const far = enemyAt(cave, "p3", { x: 9, y: 5 });

    expect(attack(cave, "p1", 1000, 0)).toBe("swung");
    expect(p1.position).toEqual({ x: 8, y: 3 });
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
    expect([front.health, above.health, below.health]).toEqual([90, 90, 90]);
  });

  it("@spec:AC-191 a Espada racha só a parede da frente e deixa as vizinhas inteiras", () => {
    const { cave, p1 } = armed("espada", 8, { x: 6, y: 3 });
    const width = cave.map.width;

    expect(attack(cave, "p1", 1000, 0)).toBe("cracked");
    expect(p1.position).toEqual({ x: 6, y: 3 });
    expect(cave.wallDamage.get(3 * width + 7)).toBe(1);
    expect(cave.wallDamage.has(2 * width + 7)).toBe(false);
    expect(cave.wallDamage.has(4 * width + 7)).toBe(false);
    expect(getCell(cave.map, 7, 2)).toBe("#");
    expect(getCell(cave.map, 7, 4)).toBe("#");
  });
});

describe("be17 — Picareta que cava 4×4", () => {
  it("@spec:AC-192 racha de uma vez as 4 paredes das 2 colunas à frente (linha dele e a de baixo) e as quebra no 2º golpe", () => {
    const { cave } = armed("picareta", 6, { x: 6, y: 3 });
    wallsEverywhere(cave, { x: 6, y: 3 });
    const area = square(7, 8, 3, 4);
    attack(cave, "p1", 1000, 0);
    for (const { x, y } of area) {
      expect(getCell(cave.map, x, y)).toBe("#");
      expect(cave.wallDamage.get(y * cave.map.width + x)).toBe(1);
    }
    attack(cave, "p1", 2000, 0);
    for (const { x, y } of area) expect(getCell(cave.map, x, y)).toBe(".");
    // Fora da área nada quebra.
    for (const { x, y } of [{ x: 7, y: 2 }, { x: 7, y: 5 }, { x: 9, y: 3 }, { x: 6, y: 4 }]) expect(getCell(cave.map, x, y)).toBe("#");
  });

  it("@spec:AC-192 rocha e bandeira dentro da área não mudam", () => {
    const { cave, p1 } = armed("picareta", 6, { x: 6, y: 3 });
    wallsEverywhere(cave, { x: 6, y: 3 });
    setCell(cave.map, 8, 3, "X");
    setCell(cave.map, 8, 4, "b");

    attack(cave, "p1", 1000, 0);
    attack(cave, "p1", 2000, 0);
    expect(getCell(cave.map, 8, 3)).toBe("X");
    expect(getCell(cave.map, 8, 4)).toBe("b");
    expect(getCell(cave.map, 7, 3)).toBe(".");
    expect(p1.points).toBe(2);
  });

  it("@spec:AC-193 na diagonal quebra em 2 golpes o quadrado 2×2 do canto, de 1 a 2 células à direita e abaixo", () => {
    const { cave } = armed("picareta", 6, { x: 6, y: 2 });
    wallsEverywhere(cave, { x: 6, y: 2 });

    [1000, 2000].forEach((now) => attack(cave, "p1", now, 45));
    for (const { x, y } of square(7, 8, 3, 4)) expect(getCell(cave.map, x, y)).toBe(".");
    for (const { x, y } of [{ x: 7, y: 2 }, { x: 6, y: 3 }, { x: 9, y: 3 }, { x: 7, y: 5 }]) expect(getCell(cave.map, x, y)).toBe("#");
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
    for (const { x, y } of square(7, 8, 3, 4)) {
      if (x === 7 && y === 3) continue;
      expect(getCell(cave.map, x, y)).toBe("#");
    }
    expect(cave.wallDamage.size).toBe(0);
  });

  it("@spec:AC-195 inimigo dentro da área mas não colado à frente não leva dano", () => {
    const { cave } = armed("picareta", 6, { x: 6, y: 3 });
    wallsEverywhere(cave, { x: 6, y: 3 });
    const enemy = enemyAt(cave, "p2", { x: 8, y: 4 });
    setCell(cave.map, 8, 4, ".");

    attack(cave, "p1", 1000, 0);
    expect(attack(cave, "p1", 2000, 0)).toBe("broke");
    expect(enemy.health).toBe(100);
    expect(getCell(cave.map, 7, 3)).toBe(".");
  });

  it("@spec:AC-196 quebrar as 4 paredes da área dá 4 pontos de matéria (1 por parede)", () => {
    const { cave, p1 } = armed("picareta", 6, { x: 6, y: 3 });
    wallsEverywhere(cave, { x: 6, y: 3 });
    expect(p1.points).toBe(0);

    attack(cave, "p1", 1000, 0);
    attack(cave, "p1", 2000, 0);
    expect(p1.points).toBe(4);
  });

  it("andar contra a parede (golpe automático) quebra a mesma área 2×2", () => {
    const { cave, p1 } = armed("picareta", 6, { x: 6, y: 3 });
    wallsEverywhere(cave, { x: 6, y: 3 });
    p1.facing = "right";

    let hits = 0;
    for (let now = 1000; hits < 2 && now < 6000; now += 100) if (move(cave, "p1", 1, 0, now) === "punched") hits += 1;
    expect(hits).toBe(2);
    for (const { x, y } of square(7, 8, 3, 4)) {
      if (x === Math.round(p1.position.x) && y === p1.position.y) continue;
      expect(getCell(cave.map, x, y)).toBe(".");
    }
    expect(p1.points).toBe(4);
  });
});
