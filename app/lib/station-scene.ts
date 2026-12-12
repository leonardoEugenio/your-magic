import { TILE_PX } from "@/app/lib/map-chunks";
import type { Frames } from "@/app/lib/pixi-textures";
import { SHEETS } from "@/app/lib/sprites";
import type { PlayerView } from "@/app/types/cave";

// Estações de cura no PixiJS (be61): desenhadas no chão, embaixo dos bonecos e da sombra da visão.
// Quebrada é a base de pedra rachada; pronta, o círculo verde com a cruz médica, animado. A já vista
// continua lá no ponto cego (ela não anda nem cai).

type Pixi = typeof import("pixi.js");

const FRAME_MS = 1000 / 6;

// Quadro da estação no instante `now`.
export function stationFrame(built: boolean, now: number): string {
  if (!built) return "estacao-quebrada";
  const frames = SHEETS.estacaoCura.animations["estacao-cura"];
  return frames[Math.floor(now / FRAME_MS) % frames.length];
}

type Station = { built: boolean; shown: string; sprite: InstanceType<Pixi["Sprite"]> };

export function createStations(PIXI: Pixi, layer: InstanceType<Pixi["Container"]>, frames: Frames) {
  const stations = new Map<string, Station>();

  // Troca o desenho se o quadro mudou. Devolve true se trocou.
  function show(station: Station, now: number): boolean {
    const name = stationFrame(station.built, now);
    if (name === station.shown) return false;
    const texture = frames(SHEETS.estacaoCura, name);
    if (!texture) return false;
    station.sprite.texture = texture;
    station.shown = name;
    return true;
  }

  return {
    // Uma view nova: as estações à vista (coordenadas da view).
    sync(view: PlayerView) {
      for (const { x, y, built } of view.stations ?? []) {
        const mapX = view.origin.x + x;
        const mapY = view.origin.y + y;
        const key = `${mapX},${mapY}`;
        let station = stations.get(key);
        if (!station) {
          const sprite = new PIXI.Sprite();
          sprite.anchor.set(0.5);
          sprite.position.set((mapX + 0.5) * TILE_PX, (mapY + 0.5) * TILE_PX);
          layer.addChild(sprite);
          station = { built, shown: "", sprite };
          stations.set(key, station);
        }
        station.built = built;
        show(station, 0);
      }
    },
    // A cada quadro: anima o círculo das prontas. Devolve true se algo mudou na tela.
    update(now: number): boolean {
      let changed = false;
      for (const station of stations.values()) changed = show(station, now) || changed;
      return changed;
    },
  };
}
