import { type ActorFrame, createActors } from "@/app/lib/actor-scene";
import type { Explored } from "@/app/lib/explored";
import { createLaser, type LaserAim } from "@/app/lib/aim-laser";
import { createSpreadCone } from "@/app/lib/spread-cone";
import { createCtf } from "@/app/lib/ctf-scene";
import { createExplosions } from "@/app/lib/explosion-scene";
import { createFlags } from "@/app/lib/flag-scene";
import { createLamps } from "@/app/lib/lamp-scene";
import { createMiner } from "@/app/lib/miner-scene";
import { createFrames } from "@/app/lib/pixi-textures";
import { createRoofs } from "@/app/lib/roof-scene";
import { createStations } from "@/app/lib/station-scene";
import { createTowers } from "@/app/lib/tower-scene";
import { createTurrets } from "@/app/lib/turret-scene";
import { createLightPixels, LIGHT_HEIGHT, LIGHT_WIDTH, writeLightAlphas } from "@/app/lib/light-map";
import { CHUNK_CELLS, createMapChunks, TILE_PX } from "@/app/lib/map-chunks";
import { knowledge } from "@/app/lib/tile-knowledge";
import { MAP_HEIGHT, MAP_WIDTH, type PlayerView } from "@/app/types/cave";

// Cena do PixiJS da caverna (be15): terreno em pedaços, pintado só onde muda,
// e a sombra da visão (imagem de 1 pixel por célula ampliada com suavização,
// presa ao mapa, com a memória longe da janela em penumbra).

type Pixi = typeof import("pixi.js");

const VOID = 0x0b0710;
// Escuridão da memória: faixas grandes o bastante para cobrir a tela toda.
const FAR = 4 * Math.max(MAP_WIDTH, MAP_HEIGHT);

export type SceneInput = { view: PlayerView; explored: Explored; shadow: boolean };

// As construções que o chão desenha, sem o ângulo da torreta (be39): o cano girando não repinta o chão.
const structuresKey = (view: PlayerView) => JSON.stringify((view.structures ?? []).map(({ x, y, type, team, health }) => [x, y, type, team, health]));

export function createCaveScene(PIXI: Pixi, stage: InstanceType<Pixi["Container"]>) {
  const world = new PIXI.Container();
  const terrain = new PIXI.Container();
  const shade = new PIXI.Container();
  // De baixo para cima: terreno, bandeiras, mineradora e brilho dos postes (a
  // sombra os escurece, be28), sombra da visão, e por cima da sombra telhados
  // e bonecos (sempre nítidos).
  const flagLayer = new PIXI.Container();
  const overlay = new PIXI.Container();
  world.addChild(terrain, flagLayer, shade, overlay);
  stage.addChild(world);
  const frames = createFrames(PIXI);
  // be61: a estação de cura é chão: fica por baixo de tudo desta camada.
  const stationLayer = new PIXI.Container();
  flagLayer.addChild(stationLayer);
  const stations = createStations(PIXI, stationLayer, frames);
  const flags = createFlags(PIXI, flagLayer, frames);
  const minerLayer = new PIXI.Container();
  const lampLayer = new PIXI.Container();
  flagLayer.addChild(minerLayer, lampLayer);
  const miner = createMiner(PIXI, minerLayer, frames);
  // be39: torretas (base e cano girando), junto da mineradora, embaixo da sombra.
  const turretLayer = new PIXI.Container();
  flagLayer.addChild(turretLayer);
  const turrets = createTurrets(PIXI, turretLayer, frames);
  const roofLayer = new PIXI.Container();
  const actorLayer = new PIXI.Container();
  overlay.addChild(roofLayer, actorLayer);
  const lamps = createLamps(PIXI, lampLayer);
  const roofs = createRoofs(PIXI, roofLayer, frames);
  const towerMemory = new PIXI.Container();
  flagLayer.addChild(towerMemory);
  const towers = createTowers(PIXI, actorLayer, towerMemory, frames);
  const actors = createActors(PIXI, actorLayer, frames);
  // Explosões de C4 por cima dos bonecos e da sombra.
  const effectLayer = new PIXI.Container();
  overlay.addChild(effectLayer);
  const explosions = createExplosions(PIXI, effectLayer);
  const laser = createLaser(PIXI, effectLayer);
  const cone = createSpreadCone(PIXI, effectLayer);
  const ctf = createCtf(PIXI, effectLayer, frames);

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
  // Imagem reaproveitada a cada pintura: só o alfa muda.
  const lightImage = new ImageData(createLightPixels(VOID), LIGHT_WIDTH, LIGHT_HEIGHT);
  // Fora do mapa tudo é escuro: quatro faixas desenhadas uma vez só (px do tile).
  const outside = new PIXI.Graphics();
  const t = TILE_PX;
  outside.rect(-FAR * t, -FAR * t, (MAP_WIDTH + 2 * FAR) * t, FAR * t);
  outside.rect(-FAR * t, MAP_HEIGHT * t, (MAP_WIDTH + 2 * FAR) * t, FAR * t);
  outside.rect(-FAR * t, 0, FAR * t, MAP_HEIGHT * t);
  outside.rect(MAP_WIDTH * t, 0, FAR * t, MAP_HEIGHT * t);
  outside.fill({ color: VOID, alpha: 1 });
  shade.addChild(outside, light);

  function paintLight({ view, explored }: SceneInput) {
    const { visibility } = knowledge(view, explored);
    const lit = new Set((view.lit ?? []).map((cell) => `${cell.x},${cell.y}`));
    writeLightAlphas(lightImage.data, view.origin, visibility, (x, y) => lit.has(`${x},${y}`));
    lightCtx.putImageData(lightImage, 0, 0);
    lightSource.update();
  }

  let painted: SceneInput | null = null;
  let paintedGround = "";
  // Quanto do mundo (px da arte) vale um pixel da tela: os bonecos são arredondados nele.
  let pixel = 1;

  // O chão e a sombra só mudam com isto (ou com a visão do mapa e a memória novas).
  // Views que só trazem outros jogadores e tiros andando não repintam nada.
  function groundChanged(input: SceneInput): boolean {
    const { view } = input;
    const ground = [view.origin.x, view.origin.y, view.rows.join(""), JSON.stringify(view.cracks), structuresKey(view), JSON.stringify(view.lit), view.reveal, view.miner !== undefined].join("|");
    const changed = painted === null || ground !== paintedGround || view.sightRows !== painted.view.sightRows || input.explored !== painted.explored;
    paintedGround = ground;
    return changed;
  }

  return {
    // Repinta o que mudou desde a última vez (view nova ou sombra liga/desliga).
    sync(input: SceneInput) {
      if (painted && input.view === painted.view && input.shadow === painted.shadow) return;
      let ground = false;
      if (input.view !== painted?.view) {
        ground = groundChanged(input);
        if (ground) for (const key of chunks.sync(input.view, input.explored, painted === null)) sources.get(key)?.update();
        const { known, visibility } = knowledge(input.view, input.explored);
        stations.sync(input.view);
        flags.sync(input.view, known);
        if (painted && input.view.mapResets !== painted.view.mapResets) miner.reset();
        miner.sync(input.view.miner, performance.now());
        lamps.sync(input.view, known, visibility);
        roofs.sync(input.view);
        towers.sync(input.view);
        turrets.sync(input.view);
        actors.sync(input.view, performance.now());
        explosions.sync(input.view, performance.now());
        laser.sync(input.view);
        cone.sync(input.view);
        ctf.sync(input.view, performance.now());
      }
      shade.visible = input.shadow;
      if (input.shadow && (ground || input.shadow !== painted?.shadow)) paintLight(input);
      painted = input;
    },
    // A cada quadro: animações (bandeira, bonecos). Devolve true se algo mudou na tela.
    // `aim`: a mira com luneta do próprio jogador (o laser), se estiver mirando.
    // `spread`: a dispersão da arma na mão (be49: o cone branco), se ela espalha.
    update(now: number, frame: ActorFrame, aim?: LaserAim, spread?: number, aimedSpread?: number): boolean {
      const flagMoved = flags.update(now);
      const healing = stations.update(now);
      const minerMoved = miner.update(now) || turrets.update(now);
      const lampsMoved = lamps.update(now);
      const exploding = explosions.update(now);
      const flagged = ctf.update(now);
      const coned = cone.update(now, frame.self, frame.lookAngle, spread, aimedSpread);
      const lasing = laser.update(frame.self, frame.lookAngle, aim) || flagged || coned;
      return actors.update(now, frame, pixel) || flagMoved || healing || minerMoved || lampsMoved || exploding || lasing;
    },
    // Câmera: `cell` px por célula; o canto da janela em (frameLeft, frameTop).
    place(cameraX: number, cameraY: number, cell: number, frameLeft: number, frameTop: number, resolution: number) {
      const snap = (value: number) => Math.round(value * resolution) / resolution;
      world.scale.set(cell / TILE_PX);
      pixel = TILE_PX / (cell * resolution);
      world.position.set(snap(frameLeft - cameraX * cell), snap(frameTop - cameraY * cell));
    },
  };
}
