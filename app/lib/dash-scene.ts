import { TILE_PX } from "@/app/lib/map-chunks";
import type { Frames, PixiTexture } from "@/app/lib/pixi-textures";
import { SHEETS } from "@/app/lib/sprites";

// Dash da Espada (clique direito), só aparência: um "corte relâmpago" em pixel art (folha
// efeitos/dash-espada, skill pixel-art). Um risco de lâmina reto do começo do dash até o boneco,
// três sombras ciano do boneco deixadas pelo caminho, faíscas, e um corte grande em meia-lua
// na chegada. São 18 sprites por boneco, criados no primeiro dash dele e reaproveitados.

type Pixi = typeof import("pixi.js");
type Sprite = InstanceType<Pixi["Sprite"]>;
type Container = InstanceType<Pixi["Container"]>;
type Point = { x: number; y: number };

// Quanto o efeito dura no total (a última sombra some por último).
export const DASH_FX_MS = 320;
// O risco tem 3 quadros (cheio, fino, pontilhado), um a cada STRIP_FRAME_MS.
const STRIP_FRAME_MS = 100;
const MAX_TILES = 8;
// Sombras e faíscas nascem onde o boneco está nestes momentos do dash (ms) e ficam ali.
const GHOST_AT = [20, 55, 90];
const GHOST_MS = 220;
const GHOST_TINT = 0x7ae8ff;
const SPARK_AT = [10, 35, 60, 85, 110];
const SPARK_FRAME_MS = 55;
// O corte da chegada começa quando o boneco para (o dash dura 108 ms) e tem 4 quadros.
const FINAL_AT = 108;
const FINAL_FRAME_MS = 48;
// Altura da mão acima dos pés do boneco: o risco passa por ela.
const HAND_Y = -9;

export type DashFx = {
  strip: Container;
  tip: Sprite;
  tiles: Sprite[];
  ghosts: Sprite[];
  sparks: Sprite[];
  final: Sprite;
  // De qual dash são as sombras e faíscas já postas, e quando cada uma nasceu (ms do dash).
  startedAt: number;
  showing: boolean;
  ghostBorn: number[];
  sparkBorn: number[];
};

export function createDashFx(PIXI: Pixi, layer: Container): DashFx {
  const sprite = (anchorX: number, anchorY: number) => {
    const made = new PIXI.Sprite();
    made.anchor.set(anchorX, anchorY);
    made.visible = false;
    return made;
  };
  const strip = new PIXI.Container();
  const tip = sprite(0, 0.5);
  const tiles = Array.from({ length: MAX_TILES }, () => sprite(0, 0.5));
  strip.addChild(tip, ...tiles);
  const ghosts = GHOST_AT.map(() => sprite(0.5, 1));
  for (const ghost of ghosts) ghost.tint = GHOST_TINT;
  const sparks = SPARK_AT.map(() => sprite(0.5, 0.5));
  const end = SHEETS.dashEspada.frames["final-0"];
  const final = sprite(end.ax, end.ay);
  layer.addChild(strip, ...ghosts, ...sparks, final);
  return { strip, tip, tiles, ghosts, sparks, final, startedAt: -Infinity, showing: false, ghostBorn: [], sparkBorn: [] };
}

export function destroyDashFx(fx: DashFx): void {
  fx.strip.destroy({ children: true });
  for (const sprite of [...fx.ghosts, ...fx.sparks, fx.final]) sprite.destroy();
}

function hide(fx: DashFx): void {
  fx.strip.visible = false;
  fx.final.visible = false;
  for (const sprite of [...fx.ghosts, ...fx.sparks]) sprite.visible = false;
}

// O risco: a ponta (que estica para completar o caminho) e ladrilhos de 16 px até o boneco.
function placeStrip(fx: DashFx, frames: Frames, age: number, from: Point, hero: Point, fallbackRad: number): void {
  const [dx, dy] = [hero.x - from.x, hero.y - from.y];
  const length = Math.hypot(dx, dy);
  const frame = Math.min(2, Math.floor(age / STRIP_FRAME_MS));
  const tipTexture = frames(SHEETS.dashEspada, `ponta-${frame}`);
  const tileTexture = frames(SHEETS.dashEspada, `rastro-${frame}`);
  fx.strip.visible = length >= 2 && tipTexture !== null && tileTexture !== null;
  if (!fx.strip.visible || !tipTexture || !tileTexture) return;
  fx.strip.position.set(from.x, from.y + HAND_Y);
  fx.strip.rotation = length > 4 ? Math.atan2(dy, dx) : fallbackRad;
  const count = Math.min(MAX_TILES, Math.max(0, Math.floor((length - TILE_PX) / TILE_PX)));
  const tipLength = length - count * TILE_PX;
  fx.tip.texture = tipTexture;
  fx.tip.visible = true;
  fx.tip.width = tipLength;
  fx.tiles.forEach((tile, index) => {
    tile.visible = index < count;
    if (!tile.visible) return;
    tile.texture = tileTexture;
    tile.position.set(tipLength + index * TILE_PX, 0);
  });
}

// Sombras do boneco: cada uma nasce onde ele está no seu momento e vai apagando ali.
function placeGhosts(fx: DashFx, age: number, hero: Point, body: PixiTexture, bodyScale: number): void {
  fx.ghosts.forEach((ghost, index) => {
    if (fx.ghostBorn[index] === undefined && age >= GHOST_AT[index]) {
      fx.ghostBorn[index] = age;
      ghost.texture = body;
      ghost.scale.set(bodyScale);
      ghost.position.set(hero.x, hero.y);
    }
    const born = fx.ghostBorn[index];
    ghost.alpha = born === undefined ? 0 : 0.7 * (1 - (age - born) / GHOST_MS);
    ghost.visible = ghost.alpha > 0;
  });
}

// Faíscas: estrelinhas deixadas pelo caminho, um pouco para um lado e para o outro do risco.
function placeSparks(fx: DashFx, frames: Frames, age: number, hero: Point, rad: number): void {
  fx.sparks.forEach((spark, index) => {
    if (fx.sparkBorn[index] === undefined && age >= SPARK_AT[index]) {
      fx.sparkBorn[index] = age;
      const side = ((index % 3) - 1) * 6;
      spark.position.set(hero.x - Math.sin(rad) * side, hero.y + HAND_Y + Math.cos(rad) * side);
    }
    const born = fx.sparkBorn[index];
    const texture = born === undefined ? null : frames(SHEETS.dashEspada, `faisca-${Math.floor((age - born) / SPARK_FRAME_MS)}`);
    spark.visible = texture !== null;
    if (texture) spark.texture = texture;
  });
}

// A cada quadro. `startedAt`: quando a tela viu o dash começar · `from`: pés do boneco no começo
// do dash e `hero`: agora (px do mundo) · `body`: o desenho do boneco, para as sombras ·
// `z`: a profundidade do boneco (as sombras e o risco ficam atrás dele; o corte, na frente) ·
// `bodyScale`: o tamanho do desenho do corpo (as skins novas são desenhadas a 75%).
// Devolve true enquanto o efeito está na tela.
export function placeDashFx(fx: DashFx, frames: Frames, now: number, startedAt: number, from: Point, hero: Point, angle: number, body: PixiTexture, z: number, bodyScale = 1): boolean {
  const age = now - startedAt;
  if (age >= DASH_FX_MS) {
    // O quadro em que o efeito some ainda conta como mudança: a tela precisa ser redesenhada sem ele.
    const wasShowing = fx.showing;
    hide(fx);
    fx.showing = false;
    return wasShowing;
  }
  fx.showing = true;
  if (fx.startedAt !== startedAt) {
    fx.startedAt = startedAt;
    fx.ghostBorn = [];
    fx.sparkBorn = [];
  }
  const rad = (angle * Math.PI) / 180;
  placeStrip(fx, frames, age, from, hero, rad);
  placeGhosts(fx, age, hero, body, bodyScale);
  placeSparks(fx, frames, age, hero, rad);
  const finalTexture = age < FINAL_AT ? null : frames(SHEETS.dashEspada, `final-${Math.floor((age - FINAL_AT) / FINAL_FRAME_MS)}`);
  fx.final.visible = finalTexture !== null;
  if (finalTexture) {
    fx.final.texture = finalTexture;
    fx.final.position.set(hero.x, hero.y + HAND_Y);
    fx.final.rotation = rad;
  }
  for (const behind of [fx.strip, ...fx.ghosts]) behind.zIndex = z - 1;
  for (const front of [fx.final, ...fx.sparks]) front.zIndex = z + 1;
  return true;
}
