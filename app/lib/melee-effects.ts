import { fistReach } from "@/app/lib/actor-pose";
import { POP_REACH, punchPopFrame, swordSlashFrame, SWORD_COMBO } from "@/app/lib/swing-pose";
import type { Frames } from "@/app/lib/pixi-textures";
import { SHEETS } from "@/app/lib/sprites";

// Efeitos dos golpes de perto (só aparência), em pixel art (folha efeitos/golpes, skill pixel-art):
// o corte da espada (um desenho para cada golpe do combo), o punho do soco e o estalo dele.
// Os desenhos miram para a direita; aqui eles são postos na mão e girados para a mira.

type Pixi = typeof import("pixi.js");
type Sprite = InstanceType<Pixi["Sprite"]>;
type Hand = { x: number; y: number };

export type MeleeParts = { slash: Sprite; fist: Sprite; pop: Sprite };

export function createMeleeEffects(PIXI: Pixi): MeleeParts {
  const parts = { slash: new PIXI.Sprite(), fist: new PIXI.Sprite(), pop: new PIXI.Sprite() };
  for (const sprite of Object.values(parts)) {
    sprite.anchor.set(0.5);
    sprite.visible = false;
    sprite.zIndex = 3;
  }
  parts.fist.zIndex = 2;
  return parts;
}

// Corte da espada: `u` é o andamento do golpe (null = sem golpe) e `move` o golpe do combo.
export function placeSwordSlash(slash: Sprite, frames: Frames, u: number | null, move: number, hand: Hand, aimRad: number): void {
  const name = u === null ? null : swordSlashFrame(move, u);
  const texture = name ? frames(SHEETS.golpes, name) : null;
  slash.visible = texture !== null;
  if (!texture || !name) return;
  const frame = SHEETS.golpes.frames[name];
  slash.texture = texture;
  slash.anchor.set(frame.ax, frame.ay);
  slash.position.set(hand.x, hand.y);
  slash.rotation = aimRad;
  slash.scale.y = SWORD_COMBO[move].mirrored ? -1 : 1;
}

// Soco: o punho vai e volta na direção da mira e estala no ponto mais esticado. `u` null = sem soco.
export function placePunch(parts: MeleeParts, frames: Frames, u: number | null, hand: Hand, aimRad: number): void {
  const fist = u === null ? null : frames(SHEETS.golpes, "punho");
  parts.fist.visible = fist !== null;
  const pop = u === null ? null : frames(SHEETS.golpes, punchPopFrame(u) ?? "");
  parts.pop.visible = pop !== null;
  if (u === null) return;
  const [cos, sin] = [Math.cos(aimRad), Math.sin(aimRad)];
  if (fist) {
    parts.fist.texture = fist;
    parts.fist.position.set(hand.x + cos * fistReach(u), hand.y + sin * fistReach(u));
    parts.fist.rotation = aimRad;
  }
  if (pop) {
    parts.pop.texture = pop;
    parts.pop.position.set(hand.x + cos * POP_REACH, hand.y + sin * POP_REACH);
  }
}
