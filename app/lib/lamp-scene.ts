import { isLamp, lampColor } from "@/app/game/scrap-yard";
import { TILE_PX } from "@/app/lib/map-chunks";
import type { Visibility } from "@/app/lib/cave-light";
import type { Known } from "@/app/lib/tile-knowledge";
import type { Position, PlayerView } from "@/app/types/cave";

// Postes de luz do ferro-velho: um brilho colorido (laranja ou ciano) que
// pisca de leve. Fica embaixo da sombra da visão (be28) e só acende nos
// postes que o jogador enxerga agora — lembrado ou nunca visto, fica apagado.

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

// Os postes da área da mineradora que o jogador enxerga agora (be28).
export function glowingLamps(view: PlayerView, known: Known, visibility: (x: number, y: number) => Visibility): Position[] {
  const area = view.miner?.area;
  if (!area) return [];
  const lamps: Position[] = [];
  for (let y = area.y; y < area.y + area.h; y++) {
    for (let x = area.x; x < area.x + area.w; x++) {
      if (visibility(x, y) === "visivel" && known(x, y) === "S" && isLamp(x, y)) lamps.push({ x, y });
    }
  }
  return lamps;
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
    return sprite;
  }

  return {
    // Uma view nova: acende os postes à vista e apaga os outros.
    sync(view: PlayerView, known: Known, visibility: (x: number, y: number) => Visibility) {
      const shown = new Set<string>();
      for (const { x, y } of glowingLamps(view, known, visibility)) {
        const key = `${x},${y}`;
        shown.add(key);
        (glows.get(key) ?? addGlow(x, y)).visible = true;
      }
      for (const [key, sprite] of glows) if (!shown.has(key)) sprite.visible = false;
    },
    // Pisca de leve, cada poste no seu ritmo. Devolve true se há poste à vista.
    update(now: number): boolean {
      if (![...glows.values()].some((sprite) => sprite.visible)) return false;
      const tick = Math.floor(now / FLICKER_MS);
      if (tick === shownTick) return false;
      shownTick = tick;
      let index = 0;
      for (const sprite of glows.values()) {
        if (sprite.visible) sprite.alpha = 0.75 + 0.25 * Math.sin(tick * 0.9 + index * 2.1);
        index++;
      }
      return true;
    },
  };
}
