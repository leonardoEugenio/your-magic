import { TILE_PX } from "@/app/lib/map-chunks";
import type { Frames } from "@/app/lib/pixi-textures";
import { SHEETS } from "@/app/lib/sprites";
import type { MinerView } from "@/app/types/cave";

// Mineradora 2 × 2 no PixiJS: apagada enquanto não tem bateria; com bateria,
// anima em 4 quadros a 6 por segundo e mostra uma barrinha do tempo restante.

type Pixi = typeof import("pixi.js");

const FRAME_MS = 1000 / 6;
const BAR_WIDTH = 28;
const BAR_REFRESH_MS = 500;
const BATTERY_MS = 5 * 60_000;

export function createMiner(PIXI: Pixi, layer: InstanceType<Pixi["Container"]>, frames: Frames) {
  const sprite = new PIXI.Sprite();
  const bar = new PIXI.Graphics();
  sprite.visible = false;
  bar.visible = false;
  layer.addChild(sprite, bar);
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
    },
    // A cada quadro. Devolve true se algo mudou na tela.
    update(now: number): boolean {
      if (!state?.on) return false;
      const changed = showFrame(`on-${Math.floor(now / FRAME_MS) % 4}`);
      if (now - barAt < BAR_REFRESH_MS) return changed;
      drawBar(now);
      return true;
    },
  };
}
