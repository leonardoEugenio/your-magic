import { BOW_DRAW } from "@/app/game/draw";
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

// Golpe em arco em três tempos: levanta a arma para trás (preparo), desce rápido
// e com força até o fim do arco (impacto) e volta ao repouso. `angle` é o desvio
// da mira em graus; `push` avança a arma na direção da mira, em pixels.
const WINDUP_END = 0.28;
const IMPACT_END = 0.55;
const easeOut = (t: number) => 1 - (1 - t) ** 2;

export function swingPhase(u: number): { angle: number; push: number } {
  if (u < WINDUP_END) {
    const t = u / WINDUP_END;
    return { angle: lerp(0, -105, easeOut(t)), push: -2 * t };
  }
  if (u < IMPACT_END) {
    const t = (u - WINDUP_END) / (IMPACT_END - WINDUP_END);
    return { angle: lerp(-105, 60, t * t), push: lerp(-2, 5, t) };
  }
  const t = (u - IMPACT_END) / (1 - IMPACT_END);
  return { angle: lerp(60, 0, easeOut(t)), push: lerp(5, 0, t) };
}

// Golpe do machado, pesado, em quatro tempos: levanta bem alto e segura (preparo longo),
// desce seco, passa um pouco do ponto com o peso (pancada) e volta devagar.
const AXE_WINDUP_END = 0.36;
const AXE_IMPACT_END = 0.54;
const AXE_HOLD_END = 0.7;

export function axeSwingPhase(u: number): { angle: number; push: number } {
  if (u < AXE_WINDUP_END) {
    const t = u / AXE_WINDUP_END;
    return { angle: lerp(0, -118, easeOut(t)), push: -3 * t };
  }
  if (u < AXE_IMPACT_END) {
    const t = (u - AXE_WINDUP_END) / (AXE_IMPACT_END - AXE_WINDUP_END);
    return { angle: lerp(-118, 72, t ** 2.4), push: lerp(-3, 6, t) };
  }
  if (u < AXE_HOLD_END) {
    const t = (u - AXE_IMPACT_END) / (AXE_HOLD_END - AXE_IMPACT_END);
    return { angle: 72 + 4 * Math.sin(Math.PI * t), push: 6 };
  }
  const t = (u - AXE_HOLD_END) / (1 - AXE_HOLD_END);
  return { angle: lerp(72, 0, easeOut(t)), push: lerp(6, 0, t) };
}

// Quadro do corte do machado (folha efeitos/machado) em cada momento do golpe; null = sem corte.
// Nasce quando a arma começa a descer e some antes de o golpe acabar.
const AXE_SLASH_STARTS = [0.4, 0.47, 0.6, 0.74];
const AXE_SLASH_END = 0.9;

export function axeSlashFrame(u: number): string | null {
  if (u < AXE_SLASH_STARTS[0] || u >= AXE_SLASH_END) return null;
  return `golpe-${AXE_SLASH_STARTS.filter((start) => u >= start).length - 1}`;
}

// Quadro da poeira da pancada no chão: começa no impacto, 4 quadros; null = sem poeira.
const AXE_DUST_STEP = 0.11;
// Onde o machado bate, a partir da mão: tantos pixels na direção da mira, e a altura do chão.
export const AXE_DUST_REACH = 22;
export const AXE_DUST_GROUND = 11;

export function axeDustFrame(u: number): string | null {
  const frame = Math.floor((u - AXE_IMPACT_END) / AXE_DUST_STEP);
  return frame >= 0 && frame < 4 ? `poeira-${frame}` : null;
}

// Quanto o boneco avança com o golpe (pixels), forte no impacto. `heavy`: o machado, que demora mais a descer.
export function swingLunge(u: number, heavy = false): number {
  const windupEnd = heavy ? AXE_WINDUP_END : WINDUP_END;
  return 3.5 * Math.sin(Math.PI * Math.min(1, Math.max(0, (u - windupEnd) / (1 - windupEnd))));
}

// Quanto do rastro do golpe aparece (0 a 1): nasce no impacto e some até o fim.
export function slashAlpha(u: number): number {
  if (u < WINDUP_END + 0.05) return 0;
  return u < IMPACT_END ? 1 : Math.max(0, 1 - (u - IMPACT_END) / (1 - IMPACT_END));
}

// Arma apontando para a mira. `u` (0 a 1) é o andamento do golpe; sem golpe, `null`.
// Espada e picareta varrem um arco; pistola e arco recuam; a bomba pula.
export function weaponPose(art: WeaponArt, aimDegrees: number, u: number | null): WeaponPose {
  const aim = radians(aimDegrees);
  let rotation = art.motion === "toss" ? 0 : aim - radians(art.baseAngle);
  let push = 0;
  let scale = 1;
  if (u !== null) {
    if (art.motion === "swing") {
      const heavy = art.frame === "machado";
      const swing = heavy ? axeSwingPhase(u) : swingPhase(u);
      rotation += radians(swing.angle);
      push = swing.push;
      scale = 1 + 0.3 * Math.sin(Math.PI * Math.min(1, Math.max(0, (u - (heavy ? AXE_WINDUP_END : WINDUP_END)) / 0.4)));
    } else if (art.motion === "recoil") {
      push = -3 * (1 - u);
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
export function gunTip(art: WeaponArt, aimDegrees: number, u: number | null, look: Direction): { x: number; y: number } | null {
  if (!art.muzzle) return null;
  const pose = weaponPose(art, aimDegrees, u);
  const across = pose.flipY ? -1 : 1;
  const ox = (art.muzzle.x - art.grip.x) * pose.scale;
  const oy = (art.muzzle.y - art.grip.y) * pose.scale * across;
  const [cos, sin] = [Math.cos(pose.rotation), Math.sin(pose.rotation)];
  const hand = HAND[look];
  return { x: hand.x + pose.dx + ox * cos - oy * sin, y: hand.y + pose.dy + ox * sin + oy * cos };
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
