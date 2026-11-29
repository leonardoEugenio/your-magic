import { gainMatter } from "@/app/game/forge";
import { STEP, cellAt } from "@/app/game/grid";
import { hitStructure, structureAt } from "@/app/game/structures";
import { type Cave, type CavePlayer, type Direction, type Position, WALL_HEALTH } from "@/app/types/cave";
import type { Weapon } from "@/app/types/weapon";

type Shape = Weapon["explosion_shape"];

// Células de uma área em volta de `center`, com raio `radius` (em células).
// Quadrado = lado 2r + 1 · círculo = distância até r · cone = 90° à frente.
export function areaCells(center: Position, radius: number, shape: Shape, direction: Direction): Position[] {
  const cells: Position[] = [];
  const forward = STEP[direction];
  for (let dy = -radius; dy <= radius; dy++) {
    for (let dx = -radius; dx <= radius; dx++) {
      const ahead = dx * forward.x + dy * forward.y;
      const side = Math.abs(dx * forward.y - dy * forward.x);
      const inside =
        shape === "quadrado" ||
        (shape === "circulo" && dx * dx + dy * dy <= radius * radius) ||
        (shape === "cone" && ahead >= 0 && side <= ahead);
      if (inside) cells.push({ x: center.x + dx, y: center.y + dy });
    }
  }
  return cells;
}

// Dano de um golpe numa parede: o dano da arma, inteiro e no mínimo 1.
export function wallDamageOf(weapon: Weapon): number {
  return Math.max(1, Math.floor(weapon.damage));
}

// Sem `structureDamage`, a arma tira das construções metade do que tira da
// pedra: muro, portão e casa são bem mais duros que a parede da caverna.
const STRUCTURE_FALLBACK_FACTOR = 0.5;

export function structureDamageOf(weapon: Weapon): number {
  return weapon.structureDamage ?? wallDamageOf(weapon) * STRUCTURE_FALLBACK_FACTOR;
}

// Golpe ou projétil que parou em `hit` tira o dano da arma das paredes
// atingidas: a parede atingida (se `hitWall`), o quadrado do raio de impacto
// em volta dela e a área da explosão (se ligada). Cada parede conta uma vez,
// mesmo coberta por mais de uma área. Rocha, bandeira e caminho não mudam.
// A parede que chega a WALL_HEALTH de dano quebra e dá 1 ponto de matéria a
// `owner` (se ele ainda estiver na caverna). Devolve quantas paredes quebraram.
export function breakArea(
  cave: Cave,
  owner: CavePlayer | undefined,
  hit: Position,
  direction: Direction,
  weapon: Weapon,
  hitWall: boolean,
  skipStructures = false,
): number {
  const targets: Position[] = [];
  if (hitWall) {
    targets.push(hit, ...areaCells(hit, Math.round(weapon.impact_radius), "quadrado", direction));
  }
  if (weapon.explosion_enabled) {
    targets.push(...areaCells(hit, Math.round(weapon.explosion_radius), weapon.explosion_shape, direction));
  }

  const damage = wallDamageOf(weapon);
  const hitCells = new Set<number>();
  const hitStructures = new Set<string>();
  for (const { x, y } of targets) {
    // Construção na célula: só ela leva o golpe (e só se for do inimigo).
    if (structureAt(cave, x, y)) {
      if (!skipStructures) hitStructures.add(`${x},${y}`);
    }
    else if (cellAt(cave.map, x, y) === "#") hitCells.add(y * cave.map.width + x);
  }
  for (const key of hitStructures) {
    const [x, y] = key.split(",").map(Number);
    hitStructure(cave, owner, x, y, structureDamageOf(weapon));
  }

  let broken = 0;
  for (const index of hitCells) {
    const taken = (cave.wallDamage.get(index) ?? 0) + damage;
    if (taken < WALL_HEALTH) {
      cave.wallDamage.set(index, taken);
      continue;
    }
    cave.wallDamage.delete(index);
    cave.map.cells[index] = ".";
    broken += 1;
    if (owner) gainMatter(owner);
  }
  return broken;
}
