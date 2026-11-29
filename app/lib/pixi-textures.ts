import type { Sheet } from "@/app/lib/sprites";

type Pixi = typeof import("pixi.js");
export type PixiTexture = InstanceType<Pixi["Texture"]>;

// Textura de um quadro de um spritesheet (pixel nítido, sem suavizar). Cada
// cena cria o seu: as fontes morrem junto com ela.
export type Frames = (sheet: Sheet, name: string) => PixiTexture | null;

export function createFrames(PIXI: Pixi): Frames {
  const sources = new Map<Sheet, InstanceType<Pixi["ImageSource"]>>();
  const textures = new Map<string, PixiTexture>();
  return (sheet, name) => {
    const frame = sheet.frames[name];
    if (!frame || !sheet.image) return null;
    const key = `${sheet.url}#${name}`;
    let texture = textures.get(key);
    if (!texture) {
      let source = sources.get(sheet);
      if (!source) {
        source = new PIXI.ImageSource({ resource: sheet.image, scaleMode: "nearest" });
        sources.set(sheet, source);
      }
      texture = new PIXI.Texture({ source, frame: new PIXI.Rectangle(frame.x, frame.y, frame.w, frame.h) });
      textures.set(key, texture);
    }
    return texture;
  };
}
