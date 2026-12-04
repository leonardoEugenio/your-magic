import { TILE_PX } from "@/app/lib/map-chunks";
import type { Frames } from "@/app/lib/pixi-textures";
import { SHEETS } from "@/app/lib/sprites";

type Pixi = typeof import("pixi.js");
type Part = { visible: boolean };
// O pedaço do boneco (actor-scene.ts) que o espantalho usa.
type DummyActor = {
  sprite: { dead?: boolean };
  floor: number;
  at: { hurt: number };
  box: InstanceType<Pixi["Container"]>;
  body: InstanceType<Pixi["Sprite"]>;
  weapon: Part; deathPuff: Part; hurtGlow: Part; hurtSpark: Part; fist: Part; pop: Part; flash: Part; slash: Part; whirl: Part; axeSlash: Part; axeDust: Part; banner: Part; bubbles: Part; roofShadow: Part;
};

// be47: desenho do espantalho de teste (folha personagens/espantalho, skill pixel-art).
// Logo depois de um golpe ele balança (esq, dir, parado); morto, pisca vermelho no lugar.

export const DUMMY_SHAKE_MS = 250;
export const DUMMY_BLINK_MS = 150;
export const DUMMY_RED = 0xff3b3b;

const SHAKE = ["espantalho-balanca-esq", "espantalho-balanca-dir", "espantalho"];

// Quadro do espantalho `sinceHitMs` depois do último golpe.
export function dummyFrame(sinceHitMs: number): string {
  if (sinceHitMs < 0 || sinceHitMs >= DUMMY_SHAKE_MS) return "espantalho";
  return SHAKE[Math.floor((sinceHitMs / DUMMY_SHAKE_MS) * SHAKE.length)];
}

// Cor do espantalho: morto, alterna vermelho e a cor normal a cada DUMMY_BLINK_MS.
export function dummyTint(dead: boolean, now: number): number {
  if (!dead) return 0xffffff;
  return Math.floor(now / DUMMY_BLINK_MS) % 2 === 0 ? DUMMY_RED : 0xffffff;
}

// Desenha o espantalho no lugar dele (sem arma nem lápide). Devolve true enquanto anima.
export function showDummy(actor: DummyActor, frames: Frames, at: { x: number; y: number }, now: number, snap: (value: number) => number): boolean {
  const { box, body } = actor;
  const texture = frames(SHEETS.espantalho, dummyFrame(now - actor.at.hurt));
  const tint = dummyTint(actor.sprite.dead === true, now);
  const changed = (texture !== null && body.texture !== texture) || body.tint !== tint;
  if (texture) body.texture = texture;
  body.tint = tint;
  body.alpha = 1;
  body.scale.set(1);
  for (const part of [actor.weapon, actor.deathPuff, actor.hurtGlow, actor.hurtSpark, actor.fist, actor.pop, actor.flash, actor.slash, actor.whirl, actor.axeSlash, actor.axeDust, actor.banner, actor.bubbles, actor.roofShadow]) part.visible = false;
  box.position.set(snap((at.x + 0.5) * TILE_PX), snap((at.y + 0.8) * TILE_PX));
  box.zIndex = actor.floor * 10_000 + box.position.y;
  return changed || actor.sprite.dead === true || now - actor.at.hurt < DUMMY_SHAKE_MS;
}
