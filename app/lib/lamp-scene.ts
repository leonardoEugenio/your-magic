import { isLamp, lampColor } from "@/app/game/scrap-yard";
import { TILE_PX } from "@/app/lib/map-chunks";
import type { Known } from "@/app/lib/tile-knowledge";
import type { PlayerView } from "@/app/types/cave";

// Postes de luz do ferro-velho: um brilho colorido (laranja ou ciano) que
// pisca de leve, desenhado por cima da sombra da visão para parecer luz de
// verdade. Só aparece nos postes que o jogador já viu.

type Pixi = typeof import("pixi.js");

const GLOW_CELLS = 7;
const FLICKER_MS = 140;
const COLORS = { laranja: "255, 170, 60", ciano: "90, 220, 255" };

// Bolinha de luz: miolo forte que some em direção à borda.
function glowCanvas(rgb: string): HTMLCanvasElement {
  const size = 64;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  const gradient = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  gradient.addColorStop(0, `rgba(${rgb}, 0.75)`);
  gradient.addColorStop(0.4, `rgba(${rgb}, 0.28)`);
  gradient.addColorStop(1, `rgba(${rgb}, 0)`);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, size, size);
  return canvas;
}

export function createLamps(PIXI: Pixi, layer: InstanceType<Pixi["Container"]>) {
  const textures = {
    laranja: new PIXI.Texture({ source: new PIXI.CanvasSource({ resource: glowCanvas(COLORS.laranja) }) }),
    ciano: new PIXI.Texture({ source: new PIXI.CanvasSource({ resource: glowCanvas(COLORS.ciano) }) }),
  };
  const glows = new Map<string, InstanceType<Pixi["Sprite"]>>();
  let shownTick = -1;

  function addGlow(x: number, y: number) {
    const sprite = new PIXI.Sprite(textures[lampColor(x, y)]);
    sprite.anchor.set(0.5);
    sprite.blendMode = "add";
    sprite.width = GLOW_CELLS * TILE_PX;
    sprite.height = GLOW_CELLS * TILE_PX;
    sprite.position.set(x * TILE_PX + TILE_PX / 2, y * TILE_PX + TILE_PX / 2);
    layer.addChild(sprite);
    glows.set(`${x},${y}`, sprite);
  }

  return {
    // Uma view nova: acende os postes vistos dentro da área da mineradora.
    sync(view: PlayerView, known: Known) {
      const area = view.miner?.area;
      if (!area) return;
      for (let y = area.y; y < area.y + area.h; y++) {
        for (let x = area.x; x < area.x + area.w; x++) {
          if (!glows.has(`${x},${y}`) && known(x, y) === "S" && isLamp(x, y)) addGlow(x, y);
        }
      }
    },
    // Pisca de leve, cada poste no seu ritmo. Devolve true se há poste aceso.
    update(now: number): boolean {
      if (glows.size === 0) return false;
      const tick = Math.floor(now / FLICKER_MS);
      if (tick === shownTick) return false;
      shownTick = tick;
      let index = 0;
      for (const sprite of glows.values()) {
        sprite.alpha = 0.75 + 0.25 * Math.sin(tick * 0.9 + index * 2.1);
        index++;
      }
      return true;
    },
  };
}
