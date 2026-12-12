import { inRoom } from "@/app/game/house-area";
import { TILE_PX } from "@/app/lib/map-chunks";
import type { Frames } from "@/app/lib/pixi-textures";
import { buildingSheet, SHEETS } from "@/app/lib/sprites";
import { STRUCTURE_FRAME } from "@/app/lib/tile-sprites";
import type { House, PlayerView } from "@/app/types/cave";

// Estações de cura no PixiJS (be61): desenhadas no chão, embaixo dos bonecos e da sombra da visão.
// Quebrada é o balcão rachado; pronta, o balcão com as poções e, em volta, a área verde que cobre o piso
// do cômodo inteiro. A já vista continua lá no ponto cego (ela não anda nem cai).
// As construções do cômodo são pintadas junto do chão (map-chunks.ts); para a área passar por baixo
// delas, a cena as desenha de novo por cima.

type Pixi = typeof import("pixi.js");
type Sprite = InstanceType<Pixi["Sprite"]>;

const FRAME_MS = 1000 / 6;

const frameAt = (names: string[], now: number) => names[Math.floor(now / FRAME_MS) % names.length];

// Quadro do balcão e da área no instante `now` (sem conserto não há área).
export const stationFrame = (built: boolean, now: number): string =>
  built ? frameAt(SHEETS.estacaoCura.animations["estacao-cura"], now) : "estacao-quebrada";
export const areaFrame = (now: number): string => frameAt(SHEETS.areaCura.animations["area-cura"], now);

type Container = InstanceType<Pixi["Container"]>;
type Station = { built: boolean; shown: string; sprite: Sprite; area: Sprite; house?: House; covers: Container; covered: Map<string, Sprite> };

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
    const area = station.built ? frames(SHEETS.areaCura, areaFrame(now)) : null;
    station.area.visible = station.covers.visible = area !== null;
    if (area) station.area.texture = area;
    return true;
  }

  // O balcão fica no meio da célula dele; a área começa na primeira célula do cômodo da casa.
  function make(view: PlayerView, x: number, y: number): Station {
    const house = view.houses?.find((h) => x >= h.x && y >= h.y && x < h.x + h.size && y < h.y + h.size);
    const area = new PIXI.Sprite();
    area.visible = false;
    if (house) area.position.set((house.x + 1) * TILE_PX, (house.y + 1) * TILE_PX);
    const sprite = new PIXI.Sprite();
    sprite.anchor.set(0.5);
    sprite.position.set((x + 0.5) * TILE_PX, (y + 0.5) * TILE_PX);
    const covers = new PIXI.Container();
    covers.visible = false;
    layer.addChild(area, covers, sprite);
    return { built: false, shown: "", sprite, area, house, covers, covered: new Map() };
  }

  // As construções do cômodo que a view mostra, repetidas por cima da área.
  function cover(view: PlayerView, { house, covers, covered }: Station) {
    for (const { x, y, type, team } of view.structures ?? []) {
      const mapX = view.origin.x + x;
      const mapY = view.origin.y + y;
      const name = STRUCTURE_FRAME[type]?.[0];
      const texture = name && house && inRoom(house, mapX, mapY) ? frames(buildingSheet(team), name) : null;
      if (!texture) continue;
      const key = `${mapX},${mapY}`;
      let sprite = covered.get(key);
      if (!sprite) {
        sprite = new PIXI.Sprite();
        sprite.position.set(mapX * TILE_PX, mapY * TILE_PX);
        covers.addChild(sprite);
        covered.set(key, sprite);
      }
      sprite.texture = texture;
    }
  }

  return {
    // Uma view nova: as estações à vista (coordenadas da view).
    sync(view: PlayerView) {
      for (const { x, y, built } of view.stations ?? []) {
        const mapX = view.origin.x + x;
        const mapY = view.origin.y + y;
        const key = `${mapX},${mapY}`;
        const station = stations.get(key) ?? make(view, mapX, mapY);
        stations.set(key, station);
        station.built = built;
        show(station, 0);
      }
      for (const station of stations.values()) cover(view, station);
    },
    // A cada quadro: anima as prontas. Devolve true se algo mudou na tela.
    update(now: number): boolean {
      let changed = false;
      for (const station of stations.values()) changed = show(station, now) || changed;
      return changed;
    },
  };
}
