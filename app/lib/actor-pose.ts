import { BOW_DRAW } from "@/app/game/draw";
import { swingOf, windupEnd } from "@/app/lib/swing-pose";
import type { WeaponArt } from "@/app/lib/weapon-art";
import type { Direction } from "@/app/types/cave";

// Pose do boneco (só aparência): qual quadro do aventureiro mostrar e como a
// arma na mão se move no golpe. Tudo função pura do tempo.

// Quanto cada pose dura depois do último passo, golpe, dash ou arma pronta.
export const WALK_MS = 250;
export const PUNCH_MS = 200;
// O golpe de espada e picareta é mais longo: levanta, desce com força e volta.
export const SWING_MS = 300;
// O machado é pesado: o golpe dele demora mais para subir e descer.
export const AXE_SWING_MS = 420;
export const DASH_MS = 220;
export const PURCHASE_GLOW_MS = 600;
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

// Arma apontando para a mira. `u` (0 a 1) é o andamento do golpe; sem golpe, `null`.
// Espada e picareta varrem um arco; pistola e arco recuam; a bomba pula.
// `comboMove`: qual golpe do combo da espada está sendo dado (0 a 3).
const radians = (degrees: number) => (degrees * Math.PI) / 180;
// Quanto o cano levanta no coice do tiro, em graus (a shotgun é a que mais chuta).
const DEFAULT_KICK = 10;
const GUN_KICK: Record<string, number> = { shotgun: 16, sniper: 7 };

// Quadro do clarão do tiro (folha efeitos/tiros): cada arma tem o seu; `sinceMs` desde o disparo.
export function muzzleFrame(weaponFrame: string, sinceMs: number): string {
  const gun = weaponFrame === "shotgun" || weaponFrame === "sniper" ? weaponFrame : "pistola";
  return `clarao-${gun}-${sinceMs < MUZZLE_MS / 2 ? 0 : 1}`;
}

export function weaponPose(art: WeaponArt, aimDegrees: number, u: number | null, comboMove = 0): WeaponPose {
  const aim = radians(aimDegrees);
  let rotation = art.motion === "toss" ? 0 : aim - radians(art.baseAngle);
  let push = 0;
  let scale = 1;
  if (u !== null) {
    if (art.motion === "swing") {
      const swing = swingOf(art.frame, u, comboMove);
      rotation += radians(swing.angle);
      push = swing.push;
      scale = 1 + 0.3 * Math.sin(Math.PI * Math.min(1, Math.max(0, (u - windupEnd(art.frame === "machado")) / 0.4)));
    } else if (art.motion === "recoil") {
      push = -3 * (1 - u);
      // Arma de fogo dá um coice: o cano levanta e volta (mirando para a esquerda, o desenho está espelhado).
      if (art.muzzle) rotation += radians(GUN_KICK[art.frame] ?? DEFAULT_KICK) * (1 - u) ** 2 * (Math.cos(aim) < 0 ? 1 : -1);
    } else {
      scale = 1 + 0.35 * Math.sin(Math.PI * u);
    }
  }
  // Pistola e arco viram de cabeça para baixo ao mirar para a esquerda: espelha na vertical.
  const flipY = art.motion === "recoil" && Math.cos(aim) < 0;
  return { rotation, dx: Math.cos(aim) * push, dy: Math.sin(aim) * push, scale: scale * (art.handScale ?? 1), flipY };
}

// be49: a boca do cano da arma na mão, em pixels a partir dos pés do boneco: a mão, o
// recuo e o pixel do cano (`art.muzzle`) girado junto com a arma (e espelhado quando
// ela vira para a esquerda). O clarão do tiro e o cone da dispersão saem daqui.
// `anchor`: onde a mão está agora, quando ela não é a fixa do aventureiro (as skins novas têm braço próprio).
export function gunTip(art: WeaponArt, aimDegrees: number, u: number | null, look: Direction, anchor?: { x: number; y: number }): { x: number; y: number } | null {
  if (!art.muzzle) return null;
  const pose = weaponPose(art, aimDegrees, u);
  const across = pose.flipY ? -1 : 1;
  const ox = (art.muzzle.x - art.grip.x) * pose.scale;
  const oy = (art.muzzle.y - art.grip.y) * pose.scale * across;
  const [cos, sin] = [Math.cos(pose.rotation), Math.sin(pose.rotation)];
  const base = anchor ?? { x: HAND[look].x + pose.dx, y: HAND[look].y + pose.dy };
  return { x: base.x + ox * cos - oy * sin, y: base.y + ox * sin + oy * cos };
}

// O soco: o punho vai até 11 pixels à frente da mão e volta.
export function fistReach(u: number): number {
  return 4 + 7 * Math.sin(Math.PI * u);
}

// Giro do machado: uma volta a cada SPIN_TURN_MS. O corpo vira junto (cada
// quadro olha para um lado) e a arma vai na ponta do braço, apontando para fora.
// be46: mais rápido (era 340 ms).
export const SPIN_TURN_MS = 240;

export function spinPose(now: number): { angle: number; look: Direction } {
  const angle = ((now / SPIN_TURN_MS) * 360) % 360;
  const looks: Direction[] = ["right", "down", "left", "up"];
  return { angle, look: looks[Math.round(angle / 90) % 4] };
}

// Arco puxado há `heldMs`: o quadro do arco (corda solta, meio puxada ou no máximo,
// nos mesmos tempos dos níveis do tiro), o quanto o braço estica (cresce aos
// poucos, sem pular) e, no máximo, o tremor da mão fazendo força.
export function drawPose(heldMs: number): { frame: string; pull: number; shake: { x: number; y: number } } {
  const level = BOW_DRAW.filter((step) => heldMs >= step.ms).length - 1;
  const full = BOW_DRAW[BOW_DRAW.length - 1].ms;
  const pull = 3 * Math.min(1, heldMs / full);
  const frames = ["arco", "arco-puxado-1", "arco-puxado-2"];
  const strain = level === BOW_DRAW.length - 1 ? 0.8 : 0;
  return {
    frame: frames[Math.max(0, level)],
    pull,
    shake: { x: Math.sin(heldMs * 0.11) * strain, y: Math.cos(heldMs * 0.157) * strain * 0.7 },
  };
}
