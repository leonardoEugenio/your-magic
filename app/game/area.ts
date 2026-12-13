import { cheatOn } from "@/app/game/cheats";
import { emitSound } from "@/app/game/sound";
import { gainMatter } from "@/app/game/forge";
import { explodeMine } from "@/app/game/landmine";
import { STEP, cellAt, setCell } from "@/app/game/grid";
import { canBreakWith, isBreakable, wallHealthAt } from "@/app/game/blocks";
import { hitStructure, structureAt } from "@/app/game/structures";
import { DARK_BLOCK_MATTER, type Cave, type CavePlayer, type Direction, type Position } from "@/app/types/cave";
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
// mesmo coberta por mais de uma área (ver damageWalls). Devolve quantas
// paredes quebraram.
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

  return damageWalls(cave, owner, targets, weapon, Infinity, skipStructures);
}

// Tira o dano da arma das paredes em `cells` (cada parede conta uma vez,
// mesmo repetida). Rocha, bandeira e caminho não mudam. A parede que chega a
// vida do bloco (wallHealthAt: 2 na base, 5 no meio, be19) quebra e dá 1 ponto de matéria (o bloco escuro,
// DARK_BLOCK_MATTER) a `owner` (se ele ainda
// estiver na caverna), até `matterCap` pontos no golpe (be17, Picareta).
// Exceções (be19): o minério industrial só quebra com a Picareta (canBreakWith) e dá 1 de
// material industrial em vez de matéria; a mina terrestre não dá nada e explode (ver explodeMine).
// Devolve quantas paredes quebraram.
export function damageWalls(
  cave: Cave,
  owner: CavePlayer | undefined,
  cells: Position[],
  weapon: Weapon,
  matterCap = Infinity,
  skipStructures = false,
): number {
  // Cheat de teste: quebra tudo de uma vez.
  const damage = cheatOn(owner, "instantBreak") ? Infinity : wallDamageOf(weapon);
  const hitCells = new Set<number>();
  const hitStructures = new Set<string>();
  for (const { x, y } of cells) {
    // Construção na célula: só ela leva o golpe (e só se for do inimigo).
    if (structureAt(cave, x, y)) {
      if (!skipStructures) hitStructures.add(`${x},${y}`);
    } else if (canBreakWith(cellAt(cave.map, x, y), weapon)) hitCells.add(y * cave.map.width + x);
  }
  for (const key of hitStructures) {
    const [x, y] = key.split(",").map(Number);
    hitStructure(cave, owner, x, y, structureDamageOf(weapon));
  }

  let broken = 0;
  let firstBroken: Position | undefined;
  for (const index of hitCells) {
    // Uma mina que explodiu neste golpe pode ter levado esta parede junto.
    if (!isBreakable(cave.map.cells[index])) continue;
    const taken = (cave.wallDamage.get(index) ?? 0) + damage;
    if (taken < wallHealthAt(cave.map, index % cave.map.width, Math.floor(index / cave.map.width))) {
      cave.wallDamage.set(index, taken);
      continue;
    }
    const cell = cave.map.cells[index];
    cave.wallDamage.delete(index);
    setCell(cave.map, index, ".");
    broken += 1;
    firstBroken ??= { x: index % cave.map.width, y: Math.floor(index / cave.map.width) };
    if (cell === "m") {
      explodeMine(cave, { x: index % cave.map.width, y: Math.floor(index / cave.map.width) });
    } else if (cell === "i") {
      if (owner) owner.industrial += 1;
    } else if (owner && broken <= matterCap) {
      const matter = cell === "D" ? DARK_BLOCK_MATTER : 1;
      for (let i = 0; i < matter; i++) gainMatter(owner);
    }
  }
  // be29: bloco quebrado por golpe ou tiro faz "toc"; o da explosão (skipStructures, só o C4) já tem o som dela.
  if (firstBroken && !skipStructures) emitSound(cave, "bloco-quebra", firstBroken);
  return broken;
}
