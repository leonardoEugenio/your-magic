import { BATTERY_MS } from "@/app/game/miner";
import { TILE_PX } from "@/app/lib/map-chunks";
import type { Frames } from "@/app/lib/pixi-textures";
import { SHEETS } from "@/app/lib/sprites";
import type { MinerView } from "@/app/types/cave";

// Mineradora 2 × 2 no PixiJS: apagada enquanto não tem bateria; com bateria,
// anima em 4 quadros a 6 por segundo, mostra uma barrinha do tempo restante e o
// círculo azul brilhante do evento (be51, pixel art), que pulsa e pisca rápido durante os 3 s para voltar.

type Pixi = typeof import("pixi.js");

const FRAME_MS = 1000 / 6;
const BAR_WIDTH = 28;
const BAR_REFRESH_MS = 500;
// be51: o círculo do evento é a pixel art `efeitos/area-extracao` (anel de RING_ART_RADIUS px, 4 quadros a 8 fps).
export const RING_ART_RADIUS = 64;
const RING_FRAME_MS = 1000 / 8;
const RING_REFRESH_MS = 80;

// Quadro do círculo no instante `now` (as faíscas correm pelo anel).
export const ringFrame = (now: number) => `area-extracao-${Math.floor(now / RING_FRAME_MS) % 4}`;

// Brilho do círculo no instante `now`: pulsa devagar; durante os 3 s para voltar, pisca rápido.
export function ringAlpha(now: number, grace: boolean): number {
  if (!grace) return 0.75 + 0.25 * Math.sin(now / 300);
  return Math.floor(now / 250) % 2 === 0 ? 1 : 0.35;
}

export function createMiner(PIXI: Pixi, layer: InstanceType<Pixi["Container"]>, frames: Frames) {
  const sprite = new PIXI.Sprite();
  const bar = new PIXI.Graphics();
  const ring = new PIXI.Sprite();
  ring.anchor.set(0.5);
  sprite.visible = false;
  bar.visible = false;
  ring.visible = false;
  // O círculo fica embaixo da máquina.
  layer.addChild(ring, sprite, bar);
  let ringAt = -Infinity;
  let ringShown = "";
  let state: MinerView | null = null;
  let seenAt = 0;
  let shownFrame = "";
  let barAt = -Infinity;

  function showFrame(name: string) {
    if (name === shownFrame) return false;
    const texture = frames(SHEETS.mineradora, name);
    if (!texture) return false;
    sprite.texture = texture;
    shownFrame = name;
    return true;
  }

  function drawBar(now: number) {
    barAt = now;
    const left = (state?.remainingMs ?? 0) - (now - seenAt);
    const ratio = Math.max(0, Math.min(1, left / BATTERY_MS));
    bar.clear();
    bar.rect(0, 0, BAR_WIDTH, 3).fill({ color: 0x1c1326 });
    bar.rect(1, 1, Math.max(0, (BAR_WIDTH - 2) * ratio), 1).fill({ color: 0xfacc15 });
  }

  return {
    // be62: rodada nova: a mineradora mudou de lugar, a desenhada some até ser vista de novo.
    reset() {
      state = null;
      sprite.visible = false;
      bar.visible = false;
      ring.visible = false;
    },
    // Uma view nova: onde está, se está ligada e quanto falta.
    sync(miner: MinerView | undefined, now: number) {
      if (!miner) return;
      state = miner;
      seenAt = now;
      sprite.position.set(miner.x * TILE_PX, miner.y * TILE_PX);
      bar.position.set(miner.x * TILE_PX + 2, (miner.y + 2) * TILE_PX + 1);
      sprite.visible = true;
      bar.visible = miner.on;
      shownFrame = "";
      showFrame(miner.on ? "on-0" : "off");
      if (miner.on) drawBar(now);
      ring.visible = miner.circle !== undefined;
      if (miner.circle) {
        ring.position.set((miner.circle.x + 0.5) * TILE_PX, (miner.circle.y + 0.5) * TILE_PX);
        // A arte tem o raio de 4 células (64 px); outro raio muda a escala.
        ring.scale.set((miner.circle.radius * TILE_PX) / RING_ART_RADIUS);
        const texture = ringShown ? null : frames(SHEETS.areaExtracao, ringFrame(now));
        if (texture) {
          ring.texture = texture;
          ringShown = ringFrame(now);
        }
      }
    },
    // A cada quadro. Devolve true se algo mudou na tela.
    update(now: number): boolean {
      if (!state?.on) return false;
      let changed = showFrame(`on-${Math.floor(now / FRAME_MS) % 4}`);
      if (ring.visible && now - ringAt >= RING_REFRESH_MS) {
        ringAt = now;
        ring.alpha = ringAlpha(now, state.grace === true);
        const name = ringFrame(now);
        const texture = name === ringShown ? null : frames(SHEETS.areaExtracao, name);
        if (texture) {
          ring.texture = texture;
          ringShown = name;
        }
        changed = true;
      }
      if (now - barAt < BAR_REFRESH_MS) return changed;
      drawBar(now);
      return true;
    },
  };
}
