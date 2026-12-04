import type { Frames } from "@/app/lib/pixi-textures";
import { SHEETS } from "@/app/lib/sprites";

// Morte do boneco (só aparência): ele clareia, achata e some atrás de uma nuvem de fumaça
// (folha efeitos/morte, skill pixel-art), e a lápide cai no lugar e quica. Quem já aparece
// morto na tela (entrou na visão depois) mostra a lápide direto.

type Pixi = typeof import("pixi.js");
type Sprite = InstanceType<Pixi["Sprite"]>;

// Quanto a animação inteira dura.
export const DEATH_MS = 450;
// O corpo achata e some nos primeiros FALL_MS; a lápide aparece em TOMB_AT e cai por TOMB_DROP_MS.
const FALL_MS = 180;
const TOMB_AT = 150;
const TOMB_DROP_MS = 260;
const TOMB_DROP_PX = 10;
const TOMB_BOUNCE_PX = 3;
// A parte da queda em que a lápide ainda está descendo (o resto é o quique).
const DROP_PART = 0.6;
const PUFF_FRAME_MS = 75;

export function createDeathPuff(PIXI: Pixi): Sprite {
  const feet = SHEETS.morte.frames["morte-0"];
  const puff = new PIXI.Sprite();
  puff.anchor.set(feet.ax, feet.ay);
  puff.visible = false;
  puff.zIndex = 6;
  return puff;
}

// Altura da lápide acima do chão (px, negativo = no ar): cai rápido e dá um quique.
export function tombDrop(sinceMs: number): number {
  const u = Math.min(1, Math.max(0, sinceMs / TOMB_DROP_MS));
  if (u < DROP_PART) return -TOMB_DROP_PX * (1 - u / DROP_PART) ** 2;
  return -TOMB_BOUNCE_PX * Math.sin((Math.PI * (u - DROP_PART)) / (1 - DROP_PART));
}

// `age`: há quantos ms a tela viu este boneco morrer. Ajusta o corpo e a fumaça e diz se o corpo
// já deve ser a lápide (`tomb`) e se a animação ainda está rodando (`animating`).
export function placeDeath(body: Sprite, puff: Sprite, frames: Frames, age: number): { tomb: boolean; animating: boolean } {
  const tomb = age >= TOMB_AT;
  body.position.x = 0;
  if (tomb) {
    body.scale.set(1);
    body.alpha = 1;
    body.position.y = tombDrop(age - TOMB_AT);
  } else {
    const k = Math.max(0, age) / FALL_MS;
    body.scale.set(1 + 0.25 * k, 1 - 0.55 * k);
    body.alpha = 1 - 0.6 * k;
    body.position.y = 0;
  }
  const texture = age < DEATH_MS ? frames(SHEETS.morte, `morte-${Math.floor(Math.max(0, age) / PUFF_FRAME_MS)}`) : null;
  puff.visible = texture !== null;
  if (texture) puff.texture = texture;
  return { tomb, animating: age < DEATH_MS };
}
