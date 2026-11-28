import type { Explored } from "@/app/lib/explored";
import { LIGHT_HEIGHT, LIGHT_MARGIN, LIGHT_WIDTH, lightAlphas, MEMORY_DARKNESS } from "@/app/lib/light-map";
import { CHUNK_CELLS, createMapChunks, TILE_PX } from "@/app/lib/map-chunks";
import { knowledge, straightCorridorTo } from "@/app/lib/tile-knowledge";
import { MAP_HEIGHT, MAP_WIDTH, VIEW_HEIGHT, VIEW_WIDTH, type PlayerView } from "@/app/types/cave";

// Cena do PixiJS da caverna (be15): terreno em pedaços, pintado só onde muda,
// e a sombra da visão (imagem de 1 pixel por célula ampliada com suavização,
// presa ao mapa, com a memória longe da janela em penumbra).

type Pixi = typeof import("pixi.js");

const VOID = 0x0b0710;
// Escuridão da memória: faixas grandes o bastante para cobrir a tela toda.
const FAR = 4 * Math.max(MAP_WIDTH, MAP_HEIGHT);

export type SceneInput = { view: PlayerView; explored: Explored; shadow: boolean };

export function createCaveScene(PIXI: Pixi, stage: InstanceType<Pixi["Container"]>) {
  const world = new PIXI.Container();
  const terrain = new PIXI.Container();
  const shade = new PIXI.Container();
  world.addChild(terrain, shade);
  stage.addChild(world);

  const sources = new Map<string, InstanceType<Pixi["CanvasSource"]>>();
  const chunks = createMapChunks((cx, cy) => {
    const canvas = document.createElement("canvas");
    canvas.width = CHUNK_CELLS * TILE_PX;
    canvas.height = CHUNK_CELLS * TILE_PX;
    const source = new PIXI.CanvasSource({ resource: canvas, scaleMode: "nearest" });
    const sprite = new PIXI.Sprite(new PIXI.Texture({ source }));
    sprite.position.set(cx * CHUNK_CELLS * TILE_PX, cy * CHUNK_CELLS * TILE_PX);
    terrain.addChild(sprite);
    sources.set(`${cx},${cy}`, source);
    return { ctx: canvas.getContext("2d")! };
  });

  const lightCanvas = document.createElement("canvas");
  lightCanvas.width = LIGHT_WIDTH;
  lightCanvas.height = LIGHT_HEIGHT;
  const lightCtx = lightCanvas.getContext("2d")!;
  const lightSource = new PIXI.CanvasSource({ resource: lightCanvas, scaleMode: "linear" });
  const light = new PIXI.Sprite(new PIXI.Texture({ source: lightSource }));
  light.scale.set(TILE_PX);
  const memoryDark = new PIXI.Graphics();
  shade.addChild(memoryDark, light);

  function paintLight({ view, explored }: SceneInput) {
    const { known, visibility } = knowledge(view, explored);
    const lit = new Set((view.lit ?? []).map((cell) => `${cell.x},${cell.y}`));
    const alphas = lightAlphas(
      (x, y) => visibility(view.origin.x + x, view.origin.y + y),
      (x, y) => lit.has(`${view.origin.x + x},${view.origin.y + y}`),
      (x, y) => straightCorridorTo(
        known,
        { x: view.origin.x + Math.floor(VIEW_WIDTH / 2), y: view.origin.y + Math.floor(VIEW_HEIGHT / 2) },
        { x: view.origin.x + x, y: view.origin.y + y },
      ),
    );
    const image = lightCtx.createImageData(LIGHT_WIDTH, LIGHT_HEIGHT);
    alphas.forEach((alpha, i) => {
      image.data.set([(VOID >> 16) & 0xff, (VOID >> 8) & 0xff, VOID & 0xff, Math.round(alpha * 255)], i * 4);
    });
    lightCtx.putImageData(image, 0, 0);
    lightSource.update();
    const left = view.origin.x - LIGHT_MARGIN;
    const top = view.origin.y - LIGHT_MARGIN;
    light.position.set(left * TILE_PX, top * TILE_PX);
    // Quatro faixas em volta da imagem de luz (em px do tile).
    const t = TILE_PX;
    const wide = (LIGHT_WIDTH + 2 * FAR) * t;
    memoryDark.clear();
    memoryDark.rect((left - FAR) * t, (top - FAR) * t, wide, FAR * t);
    memoryDark.rect((left - FAR) * t, (top + LIGHT_HEIGHT) * t, wide, FAR * t);
    memoryDark.rect((left - FAR) * t, top * t, FAR * t, LIGHT_HEIGHT * t);
    memoryDark.rect((left + LIGHT_WIDTH) * t, top * t, FAR * t, LIGHT_HEIGHT * t);
    memoryDark.fill({ color: VOID, alpha: MEMORY_DARKNESS });
  }

  let painted: SceneInput | null = null;

  return {
    // Repinta o que mudou desde a última vez (view nova ou sombra liga/desliga).
    sync(input: SceneInput) {
      if (painted && input.view === painted.view && input.shadow === painted.shadow) return;
      if (input.view !== painted?.view) {
        for (const key of chunks.sync(input.view, input.explored, painted === null)) sources.get(key)?.update();
      }
      shade.visible = input.shadow;
      if (input.shadow) paintLight(input);
      painted = input;
    },
    // Câmera: `cell` px por célula; o canto da janela em (frameLeft, frameTop).
    place(cameraX: number, cameraY: number, cell: number, frameLeft: number, frameTop: number, resolution: number) {
      const snap = (value: number) => Math.round(value * resolution) / resolution;
      world.scale.set(cell / TILE_PX);
      world.position.set(snap(frameLeft - cameraX * cell), snap(frameTop - cameraY * cell));
    },
  };
}
