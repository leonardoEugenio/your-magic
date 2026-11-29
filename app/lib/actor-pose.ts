import type { WeaponArt } from "@/app/lib/weapon-art";
import type { Direction } from "@/app/types/cave";

// Pose do boneco (só aparência): qual quadro do aventureiro mostrar e como a
// arma na mão se move no golpe. Tudo função pura do tempo.

// Quanto cada pose dura depois do último passo, golpe, dash ou arma pronta.
export const WALK_MS = 250;
export const PUNCH_MS = 200;
export const DASH_MS = 220;
export const FORGE_MS = 600;
export const MUZZLE_MS = 90;

const DIRECTION_NAME: Record<Direction, string> = { down: "baixo", up: "cima", right: "direita", left: "esquerda" };

// Parado: 2 quadros (respira) a 2 por segundo. Andando: 4 quadros a 8 por segundo.
export function bodyFrame(look: Direction, now: number, stepAt: number): string {
  const walking = now - stepAt < WALK_MS;
  const frames = walking ? 4 : 2;
  const period = walking ? 125 : 500;
  return `${DIRECTION_NAME[look]}-${walking ? "andar" : "parado"}-${Math.floor(now / period) % frames}`;
}

// Mão da arma em relação aos pés do boneco, em pixels da arte (quadro 16 × 24).
export const HAND: Record<Direction, { x: number; y: number }> = {
  down: { x: 5, y: -9 },
  up: { x: 5, y: -9 },
  right: { x: 1, y: -9 },
  left: { x: -1, y: -9 },
};

export type WeaponPose = { rotation: number; dx: number; dy: number; scale: number; flipY: boolean };

const radians = (degrees: number) => (degrees * Math.PI) / 180;
const lerp = (from: number, to: number, t: number) => from + (to - from) * t;

// Arma apontando para a mira. `u` (0 a 1) é o andamento do golpe; sem golpe, `null`.
// Espada e picareta varrem um arco; pistola e arco recuam; a bomba pula.
export function weaponPose(art: WeaponArt, aimDegrees: number, u: number | null): WeaponPose {
  const aim = radians(aimDegrees);
  let rotation = art.motion === "toss" ? 0 : aim - radians(art.baseAngle);
  let push = 0;
  let scale = 1;
  if (u !== null) {
    if (art.motion === "swing") {
      rotation += radians(lerp(-70, 40, 1 - (1 - u) ** 2));
      push = 3 * Math.sin(Math.PI * u);
    } else if (art.motion === "recoil") {
      push = -3 * (1 - u);
    } else {
      scale = 1 + 0.35 * Math.sin(Math.PI * u);
    }
  }
  // Pistola e arco viram de cabeça para baixo ao mirar para a esquerda: espelha na vertical.
  const flipY = art.motion === "recoil" && Math.cos(aim) < 0;
  return { rotation, dx: Math.cos(aim) * push, dy: Math.sin(aim) * push, scale, flipY };
}

// O soco: o punho vai até 11 pixels à frente da mão e volta.
export function fistReach(u: number): number {
  return 4 + 7 * Math.sin(Math.PI * u);
}
