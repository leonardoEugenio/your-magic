import { spawnPlayer } from "@/app/game/cave";
import { detonate } from "@/app/game/charge";
import { stepKnockbacks } from "@/app/game/knockback";
import { respawnPlayer } from "@/app/game/health";
import { normalizeWeapon } from "@/app/game/weapon";
import { punchValues } from "@/app/lib/weapon-schema";
import type { Weapon } from "@/app/types/weapon";
import { setCell, setup } from "@/test-utils/cave-fixture";

function c4(): Weapon {
  const weapon = normalizeWeapon({
    ...punchValues(),
    name: "C4",
    weapon_type: "projetil",
    damage: 2,
    explosion_enabled: true,
    explosion_radius: 2,
    explosion_shape: "quadrado",
    ammo_capacity: 3,
  });
  return { ...weapon, price: 1, plantable: true } as Weapon;
}

// Abre o miolo da caverna (y 1..7) para o empurrão ter caminho livre.
function openCave() {
  const ctx = setup();
  for (let y = 1; y <= 7; y++) for (let x = 1; x <= 18; x++) setCell(ctx.cave.map, x, y, ".");
  return ctx;
}

function plantAt(cave: ReturnType<typeof setup>["cave"], x: number, y: number) {
  cave.charges.push({ id: 1, ownerId: "p1", position: { x, y }, weapon: c4() });
}

describe("C4 empurra quem sobrevive", () => {
  it("@spec:AC-201 inimigo a 2 blocos fica com 20 de vida e vai parar a 5 blocos do C4", () => {
    const { cave, p1 } = openCave();
    p1.position = { x: 2, y: 2 };
    const enemy = spawnPlayer(cave, "p2", "outro", "azul");
    enemy.position = { x: 10, y: 4 };
    plantAt(cave, 8, 4);
    detonate(cave, "p1");
    // be30: o empurrão anda célula a célula; depois de 1 s já acabou.
    stepKnockbacks(cave, 1000);
    expect(enemy.health).toBe(20);
    expect(enemy.position).toEqual({ x: 13, y: 4 });
  });

  // Tela de morte (e92d4cc): quem morre fica na lápide onde caiu e renasce na base depois.
  it("@spec:AC-201 inimigo que morreu fica na lápide sem ser empurrado e depois renasce na base", () => {
    const { cave, p1 } = openCave();
    p1.position = { x: 2, y: 2 };
    const enemy = spawnPlayer(cave, "p2", "outro", "azul");
    enemy.position = { x: 9, y: 4 };
    plantAt(cave, 8, 4);
    detonate(cave, "p1");
    expect(enemy.dead).toMatchObject({ cause: { how: "c4" } });
    expect(enemy.position).toEqual({ x: 9, y: 4 });
    expect(respawnPlayer(cave, enemy, enemy.dead!.until)).toBe(true);
    expect(enemy.health).toBe(100);
    // Renasceu na base azul (em volta de 14,4) e ficou onde renasceu.
    expect(Math.abs(enemy.position.x - 14)).toBeLessThanOrEqual(2);
    expect(Math.abs(enemy.position.y - 4)).toBeLessThanOrEqual(2);
    expect(enemy.exact).toEqual(enemy.position);
  });

  it("@spec:AC-202 quem acionou leva o dano da distância e é empurrado; o aliado só é empurrado, até a parede", () => {
    const { cave, p1 } = openCave();
    // Aliado em (8,3) e parede 2 células acima dele, em (8,1).
    setCell(cave.map, 8, 1, "#");
    const ally = spawnPlayer(cave, "p2", "aliado", "vermelho");
    p1.position = { x: 6, y: 4 };
    ally.position = { x: 8, y: 3 };
    plantAt(cave, 8, 4);
    detonate(cave, "p1");
    stepKnockbacks(cave, 1000);
    expect(p1.health).toBe(20);
    expect(p1.position).toEqual({ x: 3, y: 4 });
    expect(ally.health).toBe(100);
    expect(ally.position).toEqual({ x: 8, y: 2 });
  });

  it("@spec:AC-203 dono em cima ou colado no C4 morre sem ser empurrado e renasce na base só com o soco e metade da matéria", () => {
    for (const start of [{ x: 8, y: 2 }, { x: 9, y: 2 }]) {
      const { cave, p1 } = openCave();
      p1.position = { ...start };
      p1.aimAngle = 90;
      p1.points = 7;
      p1.slots[1] = { weapon: c4(), progress: 1, ammo: 2 };
      plantAt(cave, 8, 2);
      detonate(cave, "p1");
      expect(p1.dead).toBeDefined();
      expect(p1.position).toEqual(start);
      expect(respawnPlayer(cave, p1, p1.dead!.until)).toBe(true);
      expect(p1.health).toBe(100);
      // be54: a arma e metade da matéria (3 de 7) ficaram na lápide.
      expect(p1.points).toBe(4);
      expect(p1.slots[1]).toBeNull();
      expect(cave.graves.at(-1)?.slots[1]?.weapon.name).toBe("C4");
      // Renasceu na base vermelha (em volta de 4,4) e ficou onde renasceu.
      expect(Math.abs(p1.position.x - 4)).toBeLessThanOrEqual(2);
      expect(Math.abs(p1.position.y - 4)).toBeLessThanOrEqual(2);
      expect(p1.exact).toEqual(p1.position);
    }
  });
});
