import { buyItem, shopItem } from "@/app/game/shop";
import { blocksBody, build, hitStructure, terrainAt } from "@/app/game/structures";
import { spawnPlayer } from "@/app/game/cave";
import { stepProjectiles } from "@/app/game/projectile";
import { TURRETS, newTurret } from "@/app/game/turret-catalog";
import { chooseTarget, reloadTurret, shotAngle, stepTurrets, turretBullet } from "@/app/game/turret";
import { deathReason } from "@/app/lib/death-info";
import { deathView } from "@/app/game/health";
import type { Cave, CaveMap, CavePlayer, CellChar } from "@/app/types/cave";
import type { Team } from "@/app/types/room";
import { caveWithoutHouses, place, setCell } from "@/test-utils/cave-fixture";

// Torreta automática (be39): loja, colocação, alvo, rajada, bala e recarga com F.

// Mapa aberto 30×15 com borda de rocha; bandeira vermelha em (5,7) e azul em (24,7).
function openMap(): CaveMap {
  const width = 30;
  const height = 15;
  const cells: CellChar[] = [];
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) cells.push(x === 0 || y === 0 || x === width - 1 || y === height - 1 ? "X" : ".");
  }
  const flags = { vermelho: { x: 5, y: 7 }, azul: { x: 24, y: 2 } };
  cells[7 * width + 5] = "r";
  cells[2 * width + 24] = "b";
  return { width, height, cells, flags };
}

function setupOpen() {
  const cave = caveWithoutHouses(openMap());
  const red = spawnPlayer(cave, "red", "merlin", "vermelho");
  const blue = spawnPlayer(cave, "blue", "morgana", "azul");
  place(red, 3, 3);
  place(blue, 3, 12);
  red.points = 0;
  red.industrial = 0;
  return { cave, red, blue };
}

// Põe uma torreta pronta na célula (x, y), com o cano no ângulo pedido.
function putTurret(cave: Cave, x: number, y: number, team: Team, angle = 0, ownerId = "red") {
  const turret = { ...newTurret("torreta", team), angle };
  cave.structures.set(y * cave.map.width + x, { type: "torreta", team, health: 200, ownerId, turret });
  return turret;
}

const soundsOf = (cave: Cave, key: string) => (cave.sounds ?? []).filter((sound) => sound.key === key);
const center = () => 0.5;

function buyTurret(cave: Cave, player: CavePlayer) {
  player.points += 100;
  player.industrial += 20;
  return buyItem(cave, player.id, "torreta");
}

describe("loja e colocação da torreta (be39)", () => {
  it("@spec:AC-390 a loja vende a torreta por 100 de matéria + 20 industrial, com os nove parâmetros no catálogo", () => {
    const { weapon, category } = shopItem("torreta");
    expect(category).toBe("mundo");
    expect(weapon.name).toBe("Torreta");
    expect(weapon.price).toBe(100);
    expect(weapon.industrialPrice).toBe(20);
    expect(TURRETS.torreta).toMatchObject({ range: 8, waitMs: 1000, damage: 8, burst: 4, spread: 8, cadenceMs: 150, hitRate: 0.75, acquireMs: 200, rotationSpeed: 180 });
    expect(TURRETS.torreta.reload).toEqual({ amount: 50, matter: 25, industrial: 5 });
    for (const text of ["8 células", "8 de dano", "4 tiros", "50 por 25 de matéria + 5 industrial"]) expect(weapon.description).toContain(text);
  });

  it("@spec:AC-391 comprar põe a torreta na barra e cobra os dois preços; sem saldo, nada muda", () => {
    const { cave, red } = setupOpen();
    red.points = 99;
    red.industrial = 20;
    expect(buyItem(cave, "red", "torreta")).toBe("no-matter");
    red.points = 100;
    red.industrial = 19;
    expect(buyItem(cave, "red", "torreta")).toBe("no-industrial");
    expect([red.points, red.industrial]).toEqual([100, 19]);
    red.industrial = 20;
    expect(buyItem(cave, "red", "torreta")).toBe("bought");
    expect(red.slots[red.selectedSlot]?.weapon.turret).toBe("torreta");
    expect([red.points, red.industrial]).toEqual([0, 0]);
  });

  it("@spec:AC-392 com a torreta na mão o clique a coloca, com 50 tiros e vida 200; fora da base, longe ou ocupado, não", () => {
    const { cave, red, blue } = setupOpen();
    expect(build(cave, "red", "torreta", 6, 3)).toBe("no-item");
    buyTurret(cave, red);
    place(red, 18, 7);
    expect(build(cave, "red", "torreta", 21, 7)).toBe("out-of-base");
    place(red, 3, 3);
    expect(build(cave, "red", "torreta", 9, 3)).toBe("too-far");
    place(blue, 5, 3);
    expect(build(cave, "red", "torreta", 5, 3)).toBe("occupied");
    expect(red.slots.some((slot) => slot?.weapon.turret)).toBe(true);

    expect(build(cave, "red", "torreta", 6, 3)).toBe("built");
    const structure = cave.structures.get(3 * cave.map.width + 6);
    expect(structure).toMatchObject({ type: "torreta", team: "vermelho", health: 200, turret: { ammo: 50 } });
    expect(red.slots.some((slot) => slot?.weapon.turret)).toBe(false);
    expect(soundsOf(cave, "construcao-colocada")).toHaveLength(1);
  });

  it("@spec:AC-393 a torreta bloqueia o corpo, para os tiros e só cai com dano inimigo (2 C4)", () => {
    const { cave, red, blue } = setupOpen();
    putTurret(cave, 6, 3, "vermelho");
    expect(blocksBody(cave, 6, 3, "vermelho")).toBe(true);
    expect(blocksBody(cave, 6, 3, "azul")).toBe(true);
    expect(terrainAt(cave, 6, 3)).toBe("#");
    hitStructure(cave, red, 6, 3, 100);
    expect(cave.structures.get(3 * cave.map.width + 6)?.health).toBe(200);
    hitStructure(cave, blue, 6, 3, 100);
    expect(cave.structures.get(3 * cave.map.width + 6)?.health).toBe(100);
    hitStructure(cave, blue, 6, 3, 100);
    expect(cave.structures.has(3 * cave.map.width + 6)).toBe(false);
  });
});

describe("a torreta atira sozinha (be39)", () => {
  it("@spec:AC-394 o alvo é o inimigo vivo mais perto, no chão, no alcance e à vista", () => {
    const { cave, red, blue } = setupOpen();
    const at = { x: 6, y: 7 };
    const stats = TURRETS.torreta;
    place(red, 8, 7);
    place(blue, 12, 7);
    expect(chooseTarget(cave, at, "vermelho", stats)?.id).toBe("blue");
    const far = spawnPlayer(cave, "far", "far", "azul");
    place(far, 6, 12);
    place(blue, 14.6, 7);
    expect(chooseTarget(cave, at, "vermelho", stats)?.id).toBe("far");
    far.dead = { cause: { how: "mine" }, until: Infinity };
    expect(chooseTarget(cave, at, "vermelho", stats)).toBeUndefined();
    place(blue, 12, 7);
    blue.floor = 1;
    expect(chooseTarget(cave, at, "vermelho", stats)).toBeUndefined();
    blue.floor = 0;
    setCell(cave.map, 9, 7, "#");
    expect(chooseTarget(cave, at, "vermelho", stats)).toBeUndefined();
  });

  it("@spec:AC-395 o cano gira a 180°/s e o primeiro tiro só sai 200 ms depois, apontado; trocar de alvo recomeça", () => {
    const { cave, blue } = setupOpen();
    const turret = putTurret(cave, 6, 7, "vermelho", 180);
    place(blue, 12, 7);
    stepTurrets(cave, 0, center);
    stepTurrets(cave, 100, center);
    expect(Math.abs(turret.angle)).toBeCloseTo(162, 5);
    stepTurrets(cave, 900, center);
    expect(turret.ammo).toBe(50);
    stepTurrets(cave, 1000, center);
    expect(turret.angle).toBeCloseTo(0, 5);
    expect(turret.ammo).toBe(49);

    // Já apontada: espera os 200 ms de aquisição, que recomeçam com outro alvo.
    const { cave: other, blue: target } = setupOpen();
    const aimed = putTurret(other, 6, 7, "vermelho", 0);
    place(target, 12, 7);
    stepTurrets(other, 0, center);
    stepTurrets(other, 150, center);
    const closer = spawnPlayer(other, "closer", "closer", "azul");
    place(closer, 9, 7);
    stepTurrets(other, 190, center);
    stepTurrets(other, 350, center);
    expect(aimed.ammo).toBe(50);
    stepTurrets(other, 390, center);
    expect(aimed.ammo).toBe(49);
  });

  it("@spec:AC-396 rajada de 4 tiros a cada 150 ms, depois 1000 ms; sem alvo a rajada acaba; sem munição não atira", () => {
    const { cave, blue } = setupOpen();
    const turret = putTurret(cave, 6, 7, "vermelho", 0);
    place(blue, 12, 7);
    stepTurrets(cave, 0, center);
    for (const now of [200, 350, 500, 650]) stepTurrets(cave, now, center);
    expect(turret.ammo).toBe(46);
    expect(soundsOf(cave, "tiro-metralhadora")).toHaveLength(4);
    stepTurrets(cave, 1600, center);
    expect(turret.ammo).toBe(46);
    stepTurrets(cave, 1650, center);
    expect(turret.ammo).toBe(45);

    // O alvo saiu no meio da rajada: ela acaba e vale a espera.
    place(blue, 25, 12);
    stepTurrets(cave, 1800, center);
    place(blue, 12, 7);
    stepTurrets(cave, 1850, center);
    stepTurrets(cave, 2100, center);
    expect(turret.ammo).toBe(45);

    turret.ammo = 0;
    for (const now of [3000, 3300, 3500]) stepTurrets(cave, now, center);
    expect(turret.ammo).toBe(0);
  });

  it("@spec:AC-397 75% das balas vão no alvo com desvio de até ±4°; as outras passam ao lado do corpo", () => {
    const stats = TURRETS.torreta;
    const reach = 0.675;
    const sequence = (...values: number[]) => () => values.shift() ?? 0;
    expect(shotAngle(stats, 30, 5, reach, sequence(0.74, 1))).toBeCloseTo(34, 5);
    expect(shotAngle(stats, 30, 5, reach, sequence(0, 0))).toBeCloseTo(26, 5);
    for (const distance of [1, 3, 8]) {
      for (const side of [0.2, 0.8]) {
        const miss = shotAngle(stats, 30, distance, reach, sequence(0.75, 0, side));
        const offset = Math.abs(miss - 30);
        expect(offset).toBeGreaterThan(stats.spread / 2);
        if (distance > reach) expect(Math.sin((offset * Math.PI) / 180) * distance).toBeGreaterThan(reach);
      }
    }
  });

  it("@spec:AC-398 a bala tira 8 de vida do inimigo (atravessa o aliado) e a morte diz que foi uma torreta", () => {
    const { cave, red, blue } = setupOpen();
    putTurret(cave, 6, 7, "vermelho", 0);
    place(red, 8, 7);
    place(blue, 11, 7);
    stepTurrets(cave, 0, center);
    stepTurrets(cave, 200, center);
    stepProjectiles(cave, 2000);
    expect(red.health).toBe(100);
    expect(blue.health).toBe(92);

    blue.health = 8;
    stepTurrets(cave, 350, center);
    stepProjectiles(cave, 4000);
    expect(blue.dead?.cause).toEqual({ how: "weapon", weapon: "Torreta" });
    expect(blue.dead?.killer).toBe("merlin");
    expect(deathReason(deathView(blue)!)).toContain("torreta");
  });

  it("@spec:AC-399 cada tiro toca o som de metralhadora na torreta e a bala é a da pistola", () => {
    const { cave, blue } = setupOpen();
    putTurret(cave, 6, 7, "vermelho", 0);
    place(blue, 12, 7);
    stepTurrets(cave, 0, center);
    stepTurrets(cave, 200, center);
    expect(soundsOf(cave, "tiro-metralhadora")).toEqual([expect.objectContaining({ position: { x: 6, y: 7 } })]);
    const bullet = turretBullet(TURRETS.torreta);
    const pistol = shopItem("pistola").weapon;
    expect(bullet.name).toBe("Torreta");
    expect([bullet.projectile_speed, bullet.projectileWidth]).toEqual([pistol.projectile_speed, pistol.projectileWidth]);
    expect(cave.projectiles[0]).toMatchObject({ team: "vermelho", weapon: { name: "Torreta" } });
  });
});

describe("recarga com F (be39)", () => {
  it("@spec:AC-401 F perto da própria torreta recarrega 50 tiros por 25 + 5; sem saldo, cheia ou longe, não", () => {
    const { cave, red } = setupOpen();
    const turret = putTurret(cave, 6, 7, "vermelho");
    const enemy = putTurret(cave, 6, 9, "azul");
    place(red, 7, 7);
    red.points = 24;
    red.industrial = 5;
    expect(reloadTurret(cave, "red")).toBe("no-materials");
    red.points = 25;
    red.industrial = 4;
    expect(reloadTurret(cave, "red")).toBe("no-materials");
    expect(turret.ammo).toBe(50);

    red.points = 100;
    red.industrial = 100;
    expect(reloadTurret(cave, "red")).toBe("reloaded");
    expect(turret.ammo).toBe(100);
    expect([red.points, red.industrial]).toEqual([75, 95]);
    expect(soundsOf(cave, "recarga-torreta")).toHaveLength(1);

    turret.ammo = 180;
    expect(reloadTurret(cave, "red")).toBe("reloaded");
    expect(turret.ammo).toBe(200);
    expect(reloadTurret(cave, "red")).toBe("full");
    expect([red.points, red.industrial]).toEqual([50, 90]);

    // Perto só da torreta inimiga, ou longe de todas: F não recarrega (detona o C4).
    place(red, 6, 10);
    expect(reloadTurret(cave, "red")).toBe("far");
    expect(enemy.ammo).toBe(50);
    place(red, 12, 12);
    expect(reloadTurret(cave, "red")).toBe("far");
  });
});
