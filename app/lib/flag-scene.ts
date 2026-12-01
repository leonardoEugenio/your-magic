import { TILE_PX } from "@/app/lib/map-chunks";
import type { Frames } from "@/app/lib/pixi-textures";
import { buildingSheet, type Team } from "@/app/lib/sprites";
import type { Known } from "@/app/lib/tile-knowledge";
import type { PlayerView } from "@/app/types/cave";

// Bandeiras no PixiJS: o pano tremula em 4 quadros a 6 por segundo (animação
// "bandeira" do spritesheet de cada time). Aparecem onde o jogador sabe que a
// bandeira está: à vista ou lembrada, como o resto do terreno.

type Pixi = typeof import("pixi.js");

const FLAG_FRAME_MS = 1000 / 6;

export function createFlags(PIXI: Pixi, layer: InstanceType<Pixi["Container"]>, frames: Frames) {
  const flags = new Map<Team, InstanceType<Pixi["Sprite"]>>();
  let shown = -1;

  function show(frame: number) {
    for (const [team, sprite] of flags) {
      const texture = frames(buildingSheet(team), `bandeira-${frame}`);
      if (texture) sprite.texture = texture;
    }
  }

  return {
    // Uma view nova: a bandeira de cada time aparece se a célula dela é conhecida.
    sync(view: PlayerView, known: Known) {
      for (const house of view.houses ?? []) {
        const x = house.x + Math.floor(house.size / 2);
        const y = house.y + Math.floor(house.size / 2);
        let sprite = flags.get(house.team);
        if (!sprite) {
          sprite = new PIXI.Sprite();
          sprite.anchor.set(0.3, 1);
          layer.addChild(sprite);
          flags.set(house.team, sprite);
          show(Math.max(shown, 0));
        }
        const char = known(x, y);
        // Roubada ou caída no chão, a bandeira não está mais na casa.
        const home = (view.flagStates ?? []).find((flag) => flag.team === house.team)?.status ?? "base";
        sprite.visible = (char === "r" || char === "b") && home === "base";
        sprite.position.set(x * TILE_PX + TILE_PX / 2, (y + 1) * TILE_PX - 1);
      }
    },
    // Quadro da animação; true se mudou e alguma bandeira está à vista.
    update(now: number): boolean {
      const frame = Math.floor(now / FLAG_FRAME_MS) % 4;
      if (frame === shown) return false;
      shown = frame;
      show(frame);
      return [...flags.values()].some((sprite) => sprite.visible);
    },
  };
}
