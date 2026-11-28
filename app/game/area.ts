import { gainMatter } from "@/app/game/forge";
import { STEP, cellAt } from "@/app/game/grid";
import type { Cave, CavePlayer, Direction, Position } from "@/app/types/cave";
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

// Quebra as paredes atingidas por um golpe ou projétil que parou em `hit`:
// a parede atingida (se `hitWall`), o quadrado do raio de impacto em volta
// dela e a área da explosão (se ligada). Rocha, bandeira e caminho não mudam.
// Cada parede quebrada dá 1 ponto de matéria a `owner` (se ele ainda estiver
// na caverna). Devolve quantas paredes quebraram.
export function breakArea(
  cave: Cave,
  owner: CavePlayer | undefined,
  hit: Position,
  direction: Direction,
  weapon: Weapon,
  hitWall: boolean,
): number {
  const targets: Position[] = [];
  if (hitWall) {
    targets.push(hit, ...areaCells(hit, Math.round(weapon.impact_radius), "quadrado", direction));
  }
  if (weapon.explosion_enabled) {
    targets.push(...areaCells(hit, Math.round(weapon.explosion_radius), weapon.explosion_shape, direction));
  }

  let broken = 0;
  for (const { x, y } of targets) {
    if (cellAt(cave.map, x, y) !== "#") continue;
    cave.map.cells[y * cave.map.width + x] = ".";
    broken += 1;
    if (owner) gainMatter(owner);
  }
  return broken;
}
