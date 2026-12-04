import type { Frames } from "@/app/lib/pixi-textures";
import { SHEETS } from "@/app/lib/sprites";

// Boneco levando dano (só aparência): pisca branco duas vezes, treme de lado e solta um estalo
// no corpo (o mesmo desenho do estalo do soco, folha efeitos/golpes). Vale para qualquer
// boneco cuja vida caiu, inclusive o do próprio jogador.

type Pixi = typeof import("pixi.js");
type Sprite = InstanceType<Pixi["Sprite"]>;

export const HURT_MS = 160;
// O brilho branco: aceso, apagado, aceso mais fraco (cada trecho acaba no tempo indicado, em ms).
const BLINKS = [
  { until: 70, alpha: 0.9 },
  { until: 110, alpha: 0 },
  { until: HURT_MS, alpha: 0.55 },
];
const SHAKE_MS = 120;
const SHAKE_STEP_MS = 30;
const SPARK_FRAME_MS = 50;
// Meio do corpo, a partir dos pés.
const CHEST_Y = -10;

export type HurtParts = { hurtGlow: Sprite; hurtSpark: Sprite };

export function createHurtParts(PIXI: Pixi): HurtParts {
  // Uma cópia do corpo somada por cima dele clareia o boneco até o branco.
  const hurtGlow = new PIXI.Sprite();
  hurtGlow.anchor.set(0.5, 1);
  hurtGlow.blendMode = "add";
  const hurtSpark = new PIXI.Sprite();
  hurtSpark.anchor.set(0.5);
  hurtSpark.position.set(0, CHEST_Y);
  hurtSpark.zIndex = 5;
  for (const sprite of [hurtGlow, hurtSpark]) sprite.visible = false;
  return { hurtGlow, hurtSpark };
}

// `age`: há quantos ms a vida deste boneco caiu. Devolve true enquanto anima.
export function placeHurt(parts: HurtParts, frames: Frames, body: Sprite, age: number): boolean {
  const active = age >= 0 && age < HURT_MS;
  const side = Math.floor(age / SHAKE_STEP_MS) % 2 === 0 ? 1 : -1;
  const shake = active && age < SHAKE_MS ? side : 0;
  body.position.x = shake;
  const alpha = active ? (BLINKS.find((blink) => age < blink.until)?.alpha ?? 0) : 0;
  parts.hurtGlow.visible = alpha > 0;
  if (alpha > 0) {
    parts.hurtGlow.texture = body.texture;
    parts.hurtGlow.alpha = alpha;
    parts.hurtGlow.position.x = shake;
  }
  const spark = active ? frames(SHEETS.golpes, `estalo-${Math.floor(age / SPARK_FRAME_MS)}`) : null;
  parts.hurtSpark.visible = spark !== null;
  if (spark) parts.hurtSpark.texture = spark;
  return active;
}
