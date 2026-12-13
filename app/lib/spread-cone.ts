import { directionForAngle } from "@/app/game/grid";
import { MOVING_MS } from "@/app/game/spread";
import { gunTip } from "@/app/lib/actor-pose";
import { TILE_PX } from "@/app/lib/map-chunks";
import { weaponArt, type WeaponArt } from "@/app/lib/weapon-art";
import type { PlayerView } from "@/app/types/cave";

// be49: cone branco na ponta da Pistola, da Sniper e da Shotgun (só aparência, só para quem segura):
// mostra a dispersão do tiro (app/game/spread.ts). Abre até a dispersão da arma andando
// e fecha parado, sempre aos poucos. Mirando, a Shotgun fica na abertura de mira.

type Pixi = typeof import("pixi.js");
type Point = { x: number; y: number };

// Comprimento do cone, em células.
export const CONE_LENGTH = 1.5;
// Em quanto tempo a abertura anda metade do caminho até o alvo.
export const CONE_HALF_LIFE_MS = 60;
// Os pés do boneco dentro da célula (app/lib/actor-scene.ts), em células.
const FEET = { x: 0.5, y: 0.8 };
// Abaixo disso (em graus) o cone fechado some.
const HIDDEN_BELOW = 0.2;

// Para onde a abertura vai: a dispersão da arma andando, ou 0 parado.
export function coneTarget(limit: number, moving: boolean): number {
  return moving ? limit : 0;
}

// A boca do cano da arma na mão, em pixels do mundo: os pés do boneco mais a ponta
// da arma desenhada (app/lib/actor-pose.ts), o mesmo lugar do clarão do tiro.
export function gunTipPx(self: Point, angle: number, art: WeaponArt): Point | null {
  const tip = gunTip(art, angle, null, directionForAngle(angle));
  return tip && { x: (self.x + FEET.x) * TILE_PX + tip.x, y: (self.y + FEET.y) * TILE_PX + tip.y };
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
  let art: WeaponArt | null = null;

  return {
    // A cada view: a arte da arma na mão (onde fica a boca do cano).
    sync(view: PlayerView) {
      art = weaponArt(view.self.weapon, view.self.weaponType);
    },
    // A cada quadro. `limit`: a dispersão da arma na mão (undefined: sem cone).
    // `aimed`: a abertura mirando, passada só enquanto se mira com a arma que a tem.
    // Devolve true se o cone está (ou estava) na tela.
    update(now: number, self: Point | null, angle: number, limit: number | undefined, aimed?: number): boolean {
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
      open = approachSpread(open, aimed ?? coneTarget(limit, now - movedAt < MOVING_MS), elapsed);
      cone.visible = open >= HIDDEN_BELOW;
      if (!cone.visible) return wasVisible;
      const muzzle = art && gunTipPx(self, angle, art);
      if (!muzzle) {
        cone.visible = false;
        return wasVisible;
      }
      const [tip, left, right] = coneCorners(muzzle, angle, open, CONE_LENGTH * TILE_PX);
      const strength = Math.min(1, open / limit);
      cone
        .clear()
        .poly([tip.x, tip.y, left.x, left.y, right.x, right.y])
        .fill({ color: 0xffffff, alpha: 0.04 + 0.04 * strength })
        .moveTo(tip.x, tip.y)
        .lineTo(left.x, left.y)
        .moveTo(tip.x, tip.y)
        .lineTo(right.x, right.y)
        .stroke({ width: 0.6, color: 0xffffff, alpha: 0.2 + 0.2 * strength });
      return true;
    },
  };
}
