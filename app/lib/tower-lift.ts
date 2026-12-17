import { entranceBlocks } from "@/app/game/tower";
import { TILE_PX } from "@/app/lib/map-chunks";
import type { PlayerView } from "@/app/types/cave";
import { isTowerCell } from "@/app/types/structure";

// O convés da torre de vigia fica uns 19 px acima do chão da célula dela. O boneco
// SOBE AOS POUCOS: entrando pela escada, ele vai ganhando altura enquanto anda da
// entrada até a plataforma, e perde altura ao voltar. Nome e vida sobem junto.
export const TOWER_LIFT_PX = 19;

type Point = { x: number; y: number };
export type TowerPair = { entrance: Point; platform: Point };

const SIDES = [
  { x: 0, y: -1 },
  { x: 1, y: 0 },
  { x: 0, y: 1 },
  { x: -1, y: 0 },
];

// Os pares entrada + plataforma das torres à vista (coordenadas do mapa).
export function towerPairs(view: PlayerView): TowerPair[] {
  const cells = (view.structures ?? []).filter((s) => isTowerCell(s.type)).map((s) => ({ type: s.type, x: view.origin.x + s.x, y: view.origin.y + s.y }));
  const platforms = cells.filter((c) => c.type === "torre_plataforma");
  const pairs: TowerPair[] = [];
  for (const entrance of cells.filter((c) => c.type === "torre_entrada")) {
    const platform = platforms.find((p) => SIDES.some((side) => p.x === entrance.x + side.x && p.y === entrance.y + side.y));
    if (platform) pairs.push({ entrance, platform });
  }
  return pairs;
}

// Quanto sobe (px do tile) quem está na posição exata (x, y): 0 na entrada, tudo na plataforma.
export function liftPxAt(pairs: TowerPair[], x: number, y: number): number {
  for (const { entrance, platform } of pairs) {
    const ux = platform.x - entrance.x;
    const uy = platform.y - entrance.y;
    const along = (x - entrance.x) * ux + (y - entrance.y) * uy;
    const across = Math.abs((x - entrance.x) * uy - (y - entrance.y) * ux);
    if (along < -1 || along > 1.7 || across > 0.8) continue;
    return TOWER_LIFT_PX * Math.min(1, Math.max(0, along));
  }
  return 0;
}

// O mesmo para quem está no andar de cima (`floor` 1); no chão não sobe.
export function towerLift(view: PlayerView, floor: number, x: number, y: number): number {
  return floor === 1 ? liftPxAt(towerPairs(view), x, y) : 0;
}

// Em células, para o nome e a vida em HTML.
export const towerLiftCells = (view: PlayerView, floor: number, x: number, y: number) => towerLift(view, floor, x, y) / TILE_PX;

// No chão, a escada da torre barra quem chega pelos lados (a mesma conta do servidor).
export function towerSideVeto(view: PlayerView): (x: number, y: number) => boolean {
  if (view.selfFloor === 1) return () => false;
  const pairs = towerPairs(view);
  return (x, y) => entranceBlocks(pairs, x, y);
}

// Tiro que sai do alto da torre: nasce na altura da arma (a do boneco lá em cima) e desce
// até o nível do chão ao longo de SHOT_DROP_CELLS células (o laser da sniper desce no mesmo trecho). `start` e `at` em células do mapa.
export const SHOT_DROP_CELLS = 6;
export function shotLiftCells(view: PlayerView, start: Point | undefined, at: Point): number {
  if (!start) return 0;
  const lift = towerLiftCells(view, 1, start.x, start.y);
  return lift * Math.max(0, 1 - Math.hypot(at.x - start.x, at.y - start.y) / SHOT_DROP_CELLS);
}
