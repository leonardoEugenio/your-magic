import { inRoom } from "@/app/game/house";
import type { Frames, PixiTexture } from "@/app/lib/pixi-textures";
import { buildingSheet, drawFrame, SHEETS, type Team } from "@/app/lib/sprites";
import { TILE_PX } from "@/app/lib/map-chunks";
import type { House, PlayerView } from "@/app/types/cave";

// Telhados no PixiJS (fase B): as telhas do spritesheet de cada time, no
// mesmo canvas que os bonecos (quem sobe no telhado fica por cima dele).
// De fora, o telhado cobre só o cômodo e deixa a moldura de paredes e a porta
// à mostra; some para quem está dentro; quem sobe anda por toda a casa.
// Chave de arte: structure/telhado.

type Pixi = typeof import("pixi.js");

type Roof = {
  shade: InstanceType<Pixi["Graphics"]>;
  roof: InstanceType<Pixi["Sprite"]>;
  hatch: InstanceType<Pixi["Sprite"]>;
  hatchBorder: InstanceType<Pixi["Graphics"]>;
};

const inHouse = (house: House, x: number, y: number) => x >= house.x && y >= house.y && x < house.x + house.size && y < house.y + house.size;

export function createRoofs(PIXI: Pixi, layer: InstanceType<Pixi["Container"]>, frames: Frames) {
  const roofs = new Map<Team, Roof>();
  const textures = new Map<string, PixiTexture>();

  // Telhas emendadas num canvas de `tiles` × `tiles` com uma linha escura em volta.
  function roofTexture(team: Team, tiles: number): PixiTexture {
    const key = `${team}-${tiles}`;
    let texture = textures.get(key);
    if (!texture) {
      const canvas = document.createElement("canvas");
      canvas.width = canvas.height = tiles * TILE_PX;
      const ctx = canvas.getContext("2d")!;
      for (let ty = 0; ty < tiles; ty++) for (let tx = 0; tx < tiles; tx++) drawFrame(ctx, buildingSheet(team), "telhado", tx * TILE_PX, ty * TILE_PX);
      ctx.strokeStyle = "#1c1326";
      ctx.lineWidth = 2;
      ctx.strokeRect(1, 1, canvas.width - 2, canvas.height - 2);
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
          house.team === view.team ||
          view.rows.some((row, y) => [...row].some((char, x) => char !== " " && inHouse(house, view.origin.x + x, view.origin.y + y)));
        // No cheat "ver tudo" os telhados somem (se vê por dentro).
        const visible = !view.reveal && seen && (onRoof || !(me && inRoom(house, me.x, me.y)));
        for (const part of [shade, roof, hatch, hatchBorder]) part.visible = visible;
        if (!visible) continue;
        const inset = onRoof ? 0 : 1;
        const side = (house.size - 2 * inset) * TILE_PX;
        roof.texture = roofTexture(house.team, house.size - 2 * inset);
        roof.position.set((house.x + inset) * TILE_PX, (house.y + inset) * TILE_PX);
        shade.clear().rect(roof.x, roof.y + 4, side, side).fill({ color: 0x000000, alpha: 0.35 });
        shade.visible = !onRoof;
        // Alçapão da escada, marcado no telhado de quem subiu.
        const stairs = frames(SHEETS[house.team], "escada");
        hatch.visible = hatchBorder.visible = onRoof;
        if (stairs) hatch.texture = stairs;
        hatch.position.set(house.stairs.x * TILE_PX, house.stairs.y * TILE_PX);
        hatchBorder.position.copyFrom(hatch.position);
      }
    },
  };
}
