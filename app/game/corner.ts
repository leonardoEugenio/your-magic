import { isOpenGround } from "@/app/game/blocks";
import { hasLineOfSight } from "@/app/game/line-of-sight";
import { terrainAt } from "@/app/game/structures";
import type { Cave, Position } from "@/app/types/cave";

// Quina fechada: passar de uma célula para a vizinha na DIAGONAL com parede
// (ou construção) dos dois lados seria atravessar o ponto em que as duas
// paredes se encostam. Golpe e tiro não passam por aí, como a visão também
// não passa: acertam antes a parede de lado no eixo em que mais andam
// (empate, a 45°: a parede do lado, na horizontal). Se quem atacou (`viewer`)
// não enxerga essa parede e enxerga a outra, vale a outra: nada racha no escuro.
// Devolve essa parede, ou null quando a passagem está livre.
export function cornerWall(cave: Cave, from: Position, to: Position, angle: number, viewer: Position = from): Position | null {
  if (from.x === to.x || from.y === to.y) return null;
  const horizontal = { x: to.x, y: from.y };
  const vertical = { x: from.x, y: to.y };
  if (isOpenGround(terrainAt(cave, horizontal.x, horizontal.y)) || isOpenGround(terrainAt(cave, vertical.x, vertical.y))) return null;
  const radians = (angle * Math.PI) / 180;
  const [aligned, other] = Math.abs(Math.cos(radians)) >= Math.abs(Math.sin(radians)) ? [horizontal, vertical] : [vertical, horizontal];
  return !hasLineOfSight(cave, viewer, aligned) && hasLineOfSight(cave, viewer, other) ? other : aligned;
}
