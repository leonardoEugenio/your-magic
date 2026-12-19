import type { SkinId } from "@/app/game/skins";
import type { Team } from "@/app/lib/sprites";
import type { ArmorLook } from "@/app/types/weapon";

// Catálogo das skins novas (porte de Appearance.luau do jogo no Roblox). O corpo de cada skin vem em folhas de 8 direções
// SEM braço: o jogo desenha o braço (skin-scene.ts). Medidas em pixels da arte da skin; o quadro tem 32 pixels de altura e
// é desenhado a 75% (SKIN_SCALE), ficando com 24 pixels, a mesma altura do aventureiro, então cabe nos mesmos corredores.
// O aventureiro (`aventureiro`) é o boneco original do web e não passa por aqui.

export const SKIN_SCALE = 0.75;

export type Dir8 = "baixo" | "baixo-direita" | "direita" | "cima-direita" | "cima" | "cima-esquerda" | "esquerda" | "baixo-esquerda";
export type Point = { x: number; y: number };
export type Hand = Point & { either?: boolean };
export type ArmArt = { upper: number; fore: number; width: number; shoulderY: number; color: number; handColor: number; outline: number; maxReach: number };
export type PadArt = { front: string; back: string; w: number; h: number };

export type SkinArt = {
  // Folha de cada time (a mesma nos dois, se a roupa não muda com o time) e, por peso de armadura, a folha do corpo vestido.
  sheets: Record<Team, string>;
  armorSheets: Record<ArmorLook, Record<Team, string>>;
  // Quanto dura cada quadro do "parado" (s), quantos quadros tem o andar e o ritmo dele.
  idle: number[];
  walkFrames: number;
  walkFps: number;
  arm: ArmArt;
  // Repouso do punho da arma e da outra mão (fixa) em cada direção, em pixels dos pés.
  hand: Record<Dir8, Hand>;
  offHand: Partial<Record<Dir8, Point>>;
  // Quanto o corpo desce em cada quadro de parado e de andar (o braço desce junto).
  bob: { idle: number[]; walk: number[] };
  // Ombreira presa no ombro (sempre, ou só com armadura média/pesada: `armorPad`).
  pad?: PadArt;
  armorPad?: PadArt;
  // Meio nível a mais para o braço ficar na frente da capa; de costas o braço fica atrás do corpo.
  armLift?: boolean;
  armBehind?: boolean;
  particles?: "around" | "mouth";
};

export const WEIGHTS: ArmorLook[] = ["leve", "media", "pesada"];
const STONE_ARMOR_COLOR = 0xb4aa98;

// De frente e de costas há uma mão de cada lado (usa a do lado da mira); de perfil o braço fica atrás do meio do corpo.
function hands(side: number, profile: number, y: number): { hand: Record<Dir8, Hand>; offHand: Partial<Record<Dir8, Point>> } {
  return {
    hand: {
      baixo: { x: side, y, either: true },
      cima: { x: side, y, either: true },
      "baixo-direita": { x: side, y },
      "cima-direita": { x: side, y },
      direita: { x: -profile, y },
      esquerda: { x: profile, y },
      "baixo-esquerda": { x: -side, y },
      "cima-esquerda": { x: -side, y },
    },
    offHand: {
      "baixo-direita": { x: -side, y },
      "cima-direita": { x: -side, y },
      "baixo-esquerda": { x: side, y },
      "cima-esquerda": { x: side, y },
    },
  };
}

const ONE_SHEET = (name: string): Pick<SkinArt, "sheets" | "armorSheets"> => ({
  sheets: { vermelho: name, azul: name },
  armorSheets: Object.fromEntries(WEIGHTS.map((weight) => [weight, { vermelho: `${name}-armadura-${weight}`, azul: `${name}-armadura-${weight}` }])) as SkinArt["armorSheets"],
});
const CAPE_BOB = { idle: [0, 0, 0, 1, 1, 1, 1, 0], walk: [1, 0, 0, 0, 1, 0, 0, 0] };
const SLOW_IDLE = [0.25, 0.25, 0.25, 0.25, 0.25, 0.25, 0.25, 0.25];

export const SKIN_ART: Record<Exclude<SkinId, "aventureiro">, SkinArt> = {
  explorador: {
    sheets: { vermelho: "explorador-vermelho", azul: "explorador-azul" },
    armorSheets: Object.fromEntries(WEIGHTS.map((weight) => [weight, { vermelho: `explorador-armadura-${weight}-vermelho`, azul: `explorador-armadura-${weight}-azul` }])) as SkinArt["armorSheets"],
    idle: [0.5, 0.5, 0.5, 0.4, 0.1],
    walkFrames: 4,
    walkFps: 8,
    arm: { upper: 3, fore: 3, width: 3, shoulderY: -12.5, color: 0xc0cbdc, handColor: 0xb86f50, outline: 0x181425, maxReach: 24 },
    ...hands(7.5, 1.5, -7),
    bob: { idle: [0, 1, 0, 1, 1], walk: [0, 1, 0, 1] },
    armorPad: { front: "ombreira-frente", back: "ombreira-costas", w: 7, h: 6 },
  },
  lorde: {
    ...ONE_SHEET("lorde"),
    idle: SLOW_IDLE,
    walkFrames: 8,
    walkFps: 16,
    arm: { upper: 3, fore: 3, width: 3, shoulderY: -11, color: 0x3a4466, handColor: 0xe3d3cf, outline: 0x0e0b14, maxReach: 24 },
    ...hands(7.5, 2.5, -5.5),
    bob: CAPE_BOB,
    pad: { front: "ombreira-frente", back: "ombreira-costas", w: 7, h: 8 },
    armLift: true,
    armBehind: true,
    particles: "around",
  },
  imperador: {
    ...ONE_SHEET("imperador"),
    idle: SLOW_IDLE,
    walkFrames: 8,
    walkFps: 16,
    arm: { upper: 3, fore: 3, width: 3, shoulderY: -12, color: 0x7b1e3a, handColor: 0xe43b44, outline: 0x181425, maxReach: 24 },
    ...hands(7.5, 2.5, -6.5),
    bob: CAPE_BOB,
    pad: { front: "ombreira-frente", back: "ombreira-costas", w: 7, h: 6 },
    armLift: true,
    armBehind: true,
    particles: "around",
  },
  dinossauro: {
    ...ONE_SHEET("dinossauro"),
    idle: SLOW_IDLE,
    walkFrames: 8,
    walkFps: 16,
    arm: { upper: 3, fore: 3, width: 3, shoulderY: -13.5, color: 0xf77622, handColor: 0xb86f50, outline: 0x181425, maxReach: 24 },
    ...hands(7.5, 1.5, -8),
    bob: CAPE_BOB,
    armorPad: { front: "ombreira-frente", back: "ombreira-costas", w: 7, h: 6 },
    armLift: true,
    armBehind: true,
    particles: "mouth",
  },
};

export const artOf = (skin: SkinId | undefined): SkinArt | null => (skin && skin !== "aventureiro" ? SKIN_ART[skin] : null);

// Braço da skin com a armadura vestida: a manga vira pedra na armadura pesada.
export function armWith(art: SkinArt, armor?: ArmorLook): ArmArt {
  return armor === "pesada" ? { ...art.arm, color: STONE_ARMOR_COLOR } : art.arm;
}

// Ombreira: a própria da skin, ou a de armadura (média e pesada) quando ela não tem uma fixa.
export function padWith(art: SkinArt, armor?: ArmorLook): PadArt | null {
  if (art.armorPad && (armor === "media" || armor === "pesada")) return art.armorPad;
  return art.pad ?? null;
}

const DIR8: Dir8[] = ["direita", "baixo-direita", "baixo", "baixo-esquerda", "esquerda", "cima-esquerda", "cima", "cima-direita"];
// A direção (das 8 do boneco) mais perto da mira, em graus (zero à direita, horário).
export function dir8(angleDegrees: number): Dir8 {
  const turn = ((angleDegrees % 360) + 360) % 360;
  return DIR8[Math.round(turn / 45) % 8];
}

// Quadro do corpo: parado respira nos tempos de `idle`, andando troca de perna a `walkFps`. `index` serve ao balanço (bob).
export function bodyFrame(art: SkinArt, facing: Dir8, walking: boolean, nowMs: number): { name: string; bob: number } {
  if (walking) {
    const index = Math.floor((nowMs / 1000) * art.walkFps) % art.walkFrames;
    return { name: `${facing}-andar-${index}`, bob: art.bob.walk[index] ?? 0 };
  }
  const total = art.idle.reduce((sum, seconds) => sum + seconds, 0);
  let left = ((nowMs / 1000) % total);
  let index = 0;
  while (index < art.idle.length - 1 && left >= art.idle[index]) left -= art.idle[index++];
  return { name: `${facing}-parado-${index}`, bob: art.bob.idle[index] ?? 0 };
}
