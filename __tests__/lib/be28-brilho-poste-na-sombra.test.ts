import type { Visibility } from "@/app/lib/cave-light";
import { isLamp } from "@/app/game/scrap-yard";
import { createLamps, glowingLamps } from "@/app/lib/lamp-scene";
import type { Known } from "@/app/lib/tile-knowledge";
import type { PlayerView } from "@/app/types/cave";

// Camadas criadas pela cena da caverna, para conferir a ordem de desenho.
const layers: { lamp?: FakeContainer; flag?: FakeContainer } = {};
jest.mock("@/app/lib/lamp-scene", () => {
  const actual = jest.requireActual("@/app/lib/lamp-scene");
  return {
    ...actual,
    createLamps: (PIXI: unknown, layer: FakeContainer) => {
      layers.lamp = layer;
      return actual.createLamps(PIXI, layer);
    },
  };
});
jest.mock("@/app/lib/flag-scene", () => ({
  createFlags: (_: unknown, layer: FakeContainer) => {
    layers.flag = layer;
    return { sync: () => {}, update: () => false };
  },
}));
jest.mock("@/app/lib/pixi-textures", () => ({ createFrames: () => () => null }));
jest.mock("@/app/lib/map-chunks", () => ({ ...jest.requireActual("@/app/lib/map-chunks"), createMapChunks: () => ({ sync: () => [] }) }));
jest.mock("@/app/lib/light-map", () => ({ ...jest.requireActual("@/app/lib/light-map"), writeLightAlphas: () => {} }));

class FakeContainer {
  children: unknown[] = [];
  parent: FakeContainer | null = null;
  visible = true;
  scale = { set: () => {} };
  position = { set: () => {} };
  addChild(...items: unknown[]) {
    for (const item of items) {
      if (item instanceof FakeContainer) item.parent = this;
      this.children.push(item);
    }
  }
}
class FakeSprite extends FakeContainer {
  alpha = 1;
  width = 0;
  height = 0;
  blendMode = "";
  anchor = { set: () => {} };
  texture: unknown;
  constructor(texture?: unknown) {
    super();
    this.texture = texture;
  }
}
class FakeGraphics extends FakeContainer {
  rect() {
    return this;
  }
  fill() {
    return this;
  }
  clear() {
    return this;
  }
}
const PIXI = {
  Container: FakeContainer,
  Sprite: FakeSprite,
  Graphics: FakeGraphics,
  Texture: class {},
  CanvasSource: class {
    update() {}
  },
} as unknown as typeof import("pixi.js");

beforeAll(() => {
  const gradient = { addColorStop: () => {} };
  jest.spyOn(HTMLCanvasElement.prototype, "getContext").mockImplementation(
    () => ({ createRadialGradient: () => gradient, fillRect: () => {}, putImageData: () => {}, fillStyle: "" }) as never,
  );
  (globalThis as { ImageData?: unknown }).ImageData ??= class {
    constructor(public data: Uint8ClampedArray) {}
  };
});

// Um poste dentro de uma área 10 × 10 da mineradora.
const area = { x: 20, y: 20, w: 10, h: 10 };
const lamp = (() => {
  for (let y = area.y; y < area.y + area.h; y++) for (let x = area.x; x < area.x + area.w; x++) if (isLamp(x, y)) return { x, y };
  throw new Error("sem poste na área");
})();
const view = { miner: { x: 24, y: 24, area, on: false, remainingMs: 0 } } as unknown as PlayerView;
const knownLamp: Known = (x, y) => (x === lamp.x && y === lamp.y ? "S" : ".");
const nothingKnown: Known = () => undefined;
const seeLamp = (state: Visibility) => (x: number, y: number): Visibility => (x === lamp.x && y === lamp.y ? state : "desconhecido");
const glowsOf = (layer: FakeContainer) => layer.children as FakeSprite[];

describe("be28 brilho do poste na sombra", () => {
  it("@spec:AC-283 poste já visto mas fora da visão fica com o brilho apagado", () => {
    const layer = new FakeContainer();
    const lamps = createLamps(PIXI, layer as never);
    lamps.sync(view, knownLamp, seeLamp("visivel"));
    expect(glowsOf(layer).filter((glow) => glow.visible)).toHaveLength(1);
    lamps.sync(view, knownLamp, seeLamp("explorado"));
    expect(glowingLamps(view, knownLamp, seeLamp("explorado"))).toEqual([]);
    expect(glowsOf(layer).every((glow) => !glow.visible)).toBe(true);
    expect(lamps.update(1000)).toBe(false);
  });

  it("@spec:AC-284 poste nunca visto não tem brilho nenhum", () => {
    const layer = new FakeContainer();
    const lamps = createLamps(PIXI, layer as never);
    lamps.sync(view, nothingKnown, seeLamp("desconhecido"));
    // Mesmo se a memória soubesse que é sucata, sem enxergar não acende.
    lamps.sync(view, knownLamp, seeLamp("desconhecido"));
    expect(glowsOf(layer)).toHaveLength(0);
  });

  it("@spec:AC-285 poste à vista brilha, e volta a brilhar ao reentrar na visão", () => {
    const layer = new FakeContainer();
    const lamps = createLamps(PIXI, layer as never);
    lamps.sync(view, knownLamp, seeLamp("visivel"));
    expect(glowingLamps(view, knownLamp, seeLamp("visivel"))).toEqual([lamp]);
    expect(glowsOf(layer).map((glow) => glow.visible)).toEqual([true]);
    lamps.sync(view, knownLamp, seeLamp("explorado"));
    lamps.sync(view, knownLamp, seeLamp("visivel"));
    expect(glowsOf(layer).map((glow) => glow.visible)).toEqual([true]);
    expect(lamps.update(1000)).toBe(true);
  });

  it("@spec:AC-286 o brilho dos postes é desenhado abaixo da sombra da visão", async () => {
    const { createCaveScene } = await import("@/app/lib/cave-scene");
    const stage = new FakeContainer();
    createCaveScene(PIXI, stage as never);
    const world = stage.children[0] as FakeContainer;
    const [, flagLayer, shade] = world.children as FakeContainer[];
    expect(layers.flag).toBe(flagLayer);
    // A camada dos postes mora dentro da camada das bandeiras/mineradora.
    expect(layers.lamp?.parent).toBe(flagLayer);
    expect(world.children.indexOf(flagLayer)).toBeLessThan(world.children.indexOf(shade));
    expect(shade.children.some((child) => child instanceof FakeGraphics)).toBe(true);
  });
});
