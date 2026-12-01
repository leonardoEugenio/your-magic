import { isOpenGround } from "@/app/game/blocks";
import { TILE_PX } from "@/app/lib/map-chunks";
import type { CellChar, PlayerView } from "@/app/types/cave";
import type { Scope } from "@/app/types/weapon";

// Laser da mira da sniper (só aparência, e só para quem mira): sai da boca da
// arma na direção do mouse e vai até onde o tiro chega ou até a primeira
// parede, com um ponto no fim. Escuro conta como parede: o laser não revela nada.

type Pixi = typeof import("pixi.js");
type Point = { x: number; y: number };

export type LaserAim = { scope: Scope; range: number };

const COLOR = 0xffd23e;
// O tiro sai na altura da mão, um pouco acima do centro (como em app/game/projectile.ts).
const MUZZLE_LIFT = 0.25;
const STEP = 0.25;

// Onde o tiro para, andando da boca da arma em passos de 1/4 de célula.
function laserEnd(blocked: (x: number, y: number) => boolean, from: Point, angle: number, length: number): Point {
  const ux = Math.cos((angle * Math.PI) / 180);
  const uy = Math.sin((angle * Math.PI) / 180);
  let last = { ...from };
  for (let distance = STEP; distance <= length + 1e-6; distance += STEP) {
    const next = { x: from.x + ux * distance, y: from.y + uy * distance };
    const [cx, cy, px, py] = [Math.round(next.x), Math.round(next.y), Math.round(last.x), Math.round(last.y)];
    // Quina fechada na diagonal: o tiro bate antes (app/game/corner.ts).
    const corner = cx !== px && cy !== py && blocked(cx, py) && blocked(px, cy);
    if (blocked(cx, cy) || corner) return last;
    last = next;
  }
  return last;
}

// Parede, rocha, construção ou escuro (célula que o jogador não enxerga agora) param o laser.
function blockedIn(view: PlayerView): (x: number, y: number) => boolean {
  const built = new Set((view.structures ?? []).map((s) => `${view.origin.x + s.x},${view.origin.y + s.y}`));
  return (x, y) => {
    if (built.has(`${x},${y}`)) return true;
    const char = (view.rows[y - view.origin.y]?.[x - view.origin.x] ?? view.sightRows?.[y]?.[x] ?? " ") as CellChar | " ";
    return char === " " || !isOpenGround(char);
  };
}

export function createLaser(PIXI: Pixi, layer: InstanceType<Pixi["Container"]>) {
  const line = new PIXI.Graphics();
  line.visible = false;
  layer.addChild(line);
  let blocked: (x: number, y: number) => boolean = () => false;

  return {
    sync(view: PlayerView) {
      blocked = blockedIn(view);
    },
    // A cada quadro. Devolve true se o laser está na tela (ele segue o boneco e a mira).
    update(self: Point | null, angle: number, aim: LaserAim | undefined): boolean {
      const shown = self !== null && aim !== undefined && aim.scope.laser === "longo";
      const changed = shown || line.visible;
      line.visible = shown;
      if (!shown) return changed;
      const from = { x: self.x, y: self.y - MUZZLE_LIFT };
      const end = laserEnd(blocked, from, angle, aim.range);
      const px = (p: Point) => [(p.x + 0.5) * TILE_PX, (p.y + 0.5) * TILE_PX] as const;
      const [x0, y0] = px(from);
      const [x1, y1] = px(end);
      line.clear().moveTo(x0, y0).lineTo(x1, y1).stroke({ width: 0.8, color: COLOR, alpha: 0.75 });
      line.circle(x1, y1, 1.4).fill({ color: COLOR, alpha: 0.95 });
      return true;
    },
  };
}
