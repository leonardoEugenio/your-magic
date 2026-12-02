import { MOVING_MS } from "@/app/game/spread";
import { TILE_PX } from "@/app/lib/map-chunks";

// be49: cone branco na frente da Pistola e da Sniper (só aparência, só para quem segura):
// mostra a dispersão do tiro (app/game/spread.ts). Abre até a dispersão da arma sem
// mirar ou andando e fecha mirando parado, sempre aos poucos.

type Pixi = typeof import("pixi.js");
type Point = { x: number; y: number };

// Comprimento do cone, em células.
export const CONE_LENGTH = 1.5;
// Em quanto tempo a abertura anda metade do caminho até o alvo.
export const CONE_HALF_LIFE_MS = 60;
// O tiro sai na altura da mão, um pouco acima do centro (como em app/game/projectile.ts).
const MUZZLE_LIFT = 0.25;
// Abaixo disso (em graus) o cone fechado some.
const HIDDEN_BELOW = 0.2;

// Para onde a abertura vai: a dispersão da arma, ou 0 mirando parado.
export function coneTarget(limit: number, aiming: boolean, moving: boolean): number {
  return aiming && !moving ? 0 : limit;
}

// Um passo da animação: anda parte do caminho até o alvo, sem passar dele.
export function approachSpread(current: number, target: number, elapsedMs: number): number {
  const kept = Math.pow(0.5, Math.max(0, elapsedMs) / CONE_HALF_LIFE_MS);
  const next = target + (current - target) * kept;
  return Math.abs(next - target) < 0.01 ? target : next;
}

// As três pontas do triângulo: a boca da arma e as duas bordas, `half` graus para cada lado da mira.
export function coneCorners(from: Point, angle: number, half: number, length = CONE_LENGTH): [Point, Point, Point] {
  const edge = (degrees: number): Point => {
    const radians = (degrees * Math.PI) / 180;
    return { x: from.x + Math.cos(radians) * length, y: from.y + Math.sin(radians) * length };
  };
  return [from, edge(angle - half), edge(angle + half)];
}

export function createSpreadCone(PIXI: Pixi, layer: InstanceType<Pixi["Container"]>) {
  const cone = new PIXI.Graphics();
  cone.visible = false;
  layer.addChild(cone);
  let open = 0;
  let lastAt = -Infinity;
  let last: Point | null = null;
  let movedAt = -Infinity;

  return {
    // A cada quadro. `limit`: a dispersão da arma na mão (undefined: sem cone).
    // Devolve true se o cone está (ou estava) na tela.
    update(now: number, self: Point | null, angle: number, limit: number | undefined, aiming: boolean): boolean {
      const elapsed = Number.isFinite(lastAt) ? now - lastAt : 0;
      lastAt = now;
      if (self && last && (self.x !== last.x || self.y !== last.y)) movedAt = now;
      last = self ? { ...self } : null;
      const wasVisible = cone.visible;
      if (!self || limit === undefined) {
        open = 0;
        cone.visible = false;
        return wasVisible;
      }
      open = approachSpread(open, coneTarget(limit, aiming, now - movedAt < MOVING_MS), elapsed);
      cone.visible = open >= HIDDEN_BELOW;
      if (!cone.visible) return wasVisible;
      const px = (p: Point) => ({ x: (p.x + 0.5) * TILE_PX, y: (p.y + 0.5) * TILE_PX });
      const [tip, left, right] = coneCorners({ x: self.x, y: self.y - MUZZLE_LIFT }, angle, open).map(px);
      const strength = Math.min(1, open / limit);
      cone
        .clear()
        .poly([tip.x, tip.y, left.x, left.y, right.x, right.y])
        .fill({ color: 0xffffff, alpha: 0.12 + 0.1 * strength })
        .moveTo(tip.x, tip.y)
        .lineTo(left.x, left.y)
        .moveTo(tip.x, tip.y)
        .lineTo(right.x, right.y)
        .stroke({ width: 0.6, color: 0xffffff, alpha: 0.45 + 0.4 * strength });
      return true;
    },
  };
}
