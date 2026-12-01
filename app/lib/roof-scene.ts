import type { Frames, PixiTexture } from "@/app/lib/pixi-textures";
import { drawFrame, houseSheet, SHEETS, type Team } from "@/app/lib/sprites";
import { TILE_PX } from "@/app/lib/map-chunks";
import type { House, PlayerView } from "@/app/types/cave";

// Telhados no PixiJS (fase B). O telhado de cada casa é um quadro grande de pixel art,
// da folha de construções da casa de cada time, que cobre a casa inteira: paredes, pilares e porta,
// com um pequeno relevo do lado da porta. Fica no mesmo canvas dos bonecos, e quem sobe
// no telhado fica por cima dele. Some para quem está dentro da casa, no cômodo, na
// porta ou na parede. Quem sobe anda por toda a casa.

type Pixi = typeof import("pixi.js");

type Roof = {
  shade: InstanceType<Pixi["Graphics"]>;
  roof: InstanceType<Pixi["Sprite"]>;
  hatch: InstanceType<Pixi["Sprite"]>;
  hatchBorder: InstanceType<Pixi["Graphics"]>;
};

const HOUSE_SIZE = 7;
const inHouse = (house: House, x: number, y: number) => x >= house.x && y >= house.y && x < house.x + house.size && y < house.y + house.size;

export function createRoofs(PIXI: Pixi, layer: InstanceType<Pixi["Container"]>, frames: Frames) {
  const roofs = new Map<Team, Roof>();
  const textures = new Map<string, PixiTexture>();

  // O telhado do time, no quadro da porta à direita ou à esquerda, num canvas de uma vez só.
  function roofTexture(team: Team, doorOnRight: boolean): PixiTexture {
    const key = `${team}-${doorOnRight ? "direita" : "esquerda"}`;
    let texture = textures.get(key);
    if (!texture) {
      const canvas = document.createElement("canvas");
      canvas.width = canvas.height = HOUSE_SIZE * TILE_PX;
      drawFrame(canvas.getContext("2d")!, houseSheet(team), doorOnRight ? "telhado-direita" : "telhado-esquerda", 0, 0);
      texture = new PIXI.Texture({ source: new PIXI.CanvasSource({ resource: canvas, scaleMode: "nearest" }) });
      textures.set(key, texture);
    }
    return texture;
  }

  function make(team: Team): Roof {
    const shade = new PIXI.Graphics();
    const roof = new PIXI.Sprite();
    const hatch = new PIXI.Sprite();
    const hatchBorder = new PIXI.Graphics().rect(0.5, 0.5, TILE_PX - 1, TILE_PX - 1).stroke({ width: 1, color: 0xfde68a });
    layer.addChild(shade, roof, hatch, hatchBorder);
    roofs.set(team, { shade, roof, hatch, hatchBorder });
    return { shade, roof, hatch, hatchBorder };
  }

  return {
    // Uma view nova: quais telhados aparecem e de que jeito.
    sync(view: PlayerView) {
      const onRoof = view.selfFloor === 1;
      const me = view.selfAt && { x: Math.round(view.selfAt.x), y: Math.round(view.selfAt.y) };
      for (const house of view.houses ?? []) {
        const { shade, roof, hatch, hatchBorder } = roofs.get(house.team) ?? make(house.team);
        const seen =
          view.reveal === true ||
          house.team === view.team ||
          view.rows.some((row, y) => [...row].some((char, x) => char !== " " && inHouse(house, view.origin.x + x, view.origin.y + y)));
        // Em cima desta casa (e não numa torre de vigia, que também é o andar de cima).
        const onThisRoof = onRoof && me !== undefined && inHouse(house, me.x, me.y);
        const visible = seen && (onRoof || !(me && inHouse(house, me.x, me.y)));
        for (const part of [shade, roof, hatch, hatchBorder]) part.visible = visible;
        if (!visible) continue;
        const side = house.size * TILE_PX;
        roof.texture = roofTexture(house.team, house.door.x > house.x + house.size / 2);
        roof.position.set(house.x * TILE_PX, house.y * TILE_PX);
        shade.clear().rect(roof.x, roof.y + 4, side, side).fill({ color: 0x000000, alpha: 0.35 });
        shade.visible = !onThisRoof;
        // Alçapão da escada, marcado no telhado de quem subiu.
        const stairs = frames(SHEETS[house.team], "escada");
        hatch.visible = hatchBorder.visible = onThisRoof;
        if (stairs) hatch.texture = stairs;
        hatch.position.set(house.stairs.x * TILE_PX, house.stairs.y * TILE_PX);
        hatchBorder.position.copyFrom(hatch.position);
      }
    },
  };
}
