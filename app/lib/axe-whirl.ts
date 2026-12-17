import { AXE_DUST_GROUND, AXE_DUST_REACH, axeDustFrame, axeSlashFrame } from "@/app/lib/swing-pose";
import { TILE_PX } from "@/app/lib/map-chunks";
import type { Frames } from "@/app/lib/pixi-textures";
import { SHEETS } from "@/app/lib/sprites";

// Redemoinho do giro do machado (só aparência), em pixel art (folha efeitos/machado, skill pixel-art):
// uma lâmina de vento grossa atrás da cabeça do machado, o anel pontilhado do alcance
// (2 blocos, be46) mostrando a área atingida, e poeira jogada para fora.
// A folha tem um quadro para cada 45° do giro: o desenho não é girado, só trocado.

type Pixi = typeof import("pixi.js");
type Sprite = InstanceType<Pixi["Sprite"]>;

// Raio do desenho em pixels: o alcance do giro (2 blocos).
export const WHIRL_RADIUS = 2 * TILE_PX;
const WHIRL_FRAMES = 8;

// Quadro do redemoinho para o machado apontando para `angle` (graus, zero à direita, horário).
export function whirlFrame(angle: number): string {
  const turn = ((angle % 360) + 360) % 360;
  return `giro-${Math.floor((turn / 360) * WHIRL_FRAMES) % WHIRL_FRAMES}`;
}

export function createWhirl(PIXI: Pixi): Sprite {
  const whirl = new PIXI.Sprite();
  whirl.anchor.set(0.5);
  whirl.visible = false;
  whirl.zIndex = 4;
  return whirl;
}

// `spin`: a pose do giro agora (ou null, sem giro).
export function placeWhirl(whirl: Sprite, frames: Frames, spin: { angle: number } | null): void {
  const texture = spin ? frames(SHEETS.efeitoMachado, whirlFrame(spin.angle)) : null;
  whirl.visible = texture !== null;
  if (!texture) return;
  whirl.texture = texture;
  whirl.position.set(0, -8);
}

// Golpe normal do machado: o corte em meia-lua, na mão e virado para a mira, e a poeira
// da pancada onde ele bate no chão (esta não gira).
export function createAxeSwing(PIXI: Pixi): { axeSlash: Sprite; axeDust: Sprite } {
  const hand = SHEETS.efeitoMachado.frames["golpe-0"];
  const axeSlash = new PIXI.Sprite();
  axeSlash.anchor.set(hand.ax, hand.ay);
  const axeDust = new PIXI.Sprite();
  axeDust.anchor.set(0.5, 1);
  for (const sprite of [axeSlash, axeDust]) {
    sprite.visible = false;
    sprite.zIndex = 3;
  }
  return { axeSlash, axeDust };
}

// `u`: andamento do golpe do machado (0 a 1), ou null sem golpe. `hand`: a mão, em pixels a partir dos pés.
export function placeAxeSwing(parts: { axeSlash: Sprite; axeDust: Sprite }, frames: Frames, u: number | null, hand: { x: number; y: number }, aimRad: number): void {
  const slash = u === null ? null : frames(SHEETS.efeitoMachado, axeSlashFrame(u) ?? "");
  parts.axeSlash.visible = slash !== null;
  if (slash) {
    parts.axeSlash.texture = slash;
    parts.axeSlash.position.set(hand.x, hand.y);
    parts.axeSlash.rotation = aimRad;
  }
  const dust = u === null ? null : frames(SHEETS.efeitoMachado, axeDustFrame(u) ?? "");
  parts.axeDust.visible = dust !== null;
  if (dust) {
    parts.axeDust.texture = dust;
    parts.axeDust.position.set(hand.x + Math.cos(aimRad) * AXE_DUST_REACH, hand.y + Math.sin(aimRad) * AXE_DUST_REACH + AXE_DUST_GROUND);
  }
}
