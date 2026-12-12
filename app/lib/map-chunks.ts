import type { Explored } from "@/app/lib/explored";
import type { StructureLook } from "@/app/lib/structure-art";
import type { FlagTeam } from "@/app/lib/tile-art";
import { tileArt, type TileArtProps } from "@/app/lib/tile-art";
import { paintTileSprites } from "@/app/lib/tile-sprites";
import { STRUCTURES } from "@/app/types/structure";
import { knowledge, tilePropsAt } from "@/app/lib/tile-knowledge";
import { paintArt, type PaintTarget } from "@/app/lib/tile-paint";
import { inHouse } from "@/app/game/house";
import { inYard } from "@/app/game/scrap-yard";
import { MAP_HEIGHT, MAP_WIDTH, type PlayerView, type Yard } from "@/app/types/cave";

// Textura do mapa que o jogador conhece, em pedaços (chunks) de
// CHUNK_CELLS × CHUNK_CELLS células, 16 px por célula. Cada célula só é pintada
// quando o que ela mostra muda (tipo, bordas, rachadura, bandeira); um passo
// sem nada novo não pinta nada. Só os pedaços que mudaram são reenviados à GPU.

export const TILE_PX = 16;
export const CHUNK_CELLS = 16;

export type ChunkSurface = { ctx: PaintTarget & Pick<CanvasRenderingContext2D, "clearRect"> };

// Assinatura do que a célula mostra: mudou, repinta.
function signature(props: TileArtProps | null): string {
  if (!props) return "";
  const { kind, yard, bare, front, rim, shadow, cracked, crackStage, flag, mat, structure: s } = props;
  const built = (s ? `|${s.type}${s.team}${s.damaged ? "d" : ""}` : "") + (mat ? `|tapete${mat}` : "");
  return `${kind}${yard ? "y" : ""}${bare ? "b" : ""}${front ? "f" : ""}${rim ? "r" : ""}${shadow ? "s" : ""}${cracked ? `c${crackStage ?? ""}` : ""}${flag ?? ""}${built}`;
}

export const chunkKey = (cx: number, cy: number) => `${cx},${cy}`;

export function createMapChunks(createSurface: (cx: number, cy: number) => ChunkSurface) {
  const chunks = new Map<string, ChunkSurface>();
  const painted = new Map<string, string>();
  // Construções que o jogador já viu (ficam desenhadas na memória, como o terreno).
  const structures = new Map<string, StructureLook>();
  // Tapetes na frente das portas das casas (as casas não mudam de lugar).
  const mats = new Map<string, FlagTeam>();
  let wasReveal = false;
  // Área da mineradora, guardada na primeira vez que o jogador a vê.
  let yard: Yard | null = null;

  function rememberMats(view: PlayerView) {
    for (const house of view.houses ?? []) {
      const outward = house.door.x > house.x + house.size / 2 ? 1 : -1;
      mats.set(`${house.door.x + outward},${house.door.y}`, house.team);
    }
  }

  // Guarda as construções desta view e devolve as células cujo desenho mudou.
  function rememberStructures(view: PlayerView): [number, number][] {
    const before = new Map(structures);
    view.rows.forEach((row, y) => {
      for (let x = 0; x < row.length; x++) if (row[x] !== " ") structures.delete(`${view.origin.x + x},${view.origin.y + y}`);
    });
    for (const { x, y, type, team, health } of view.structures ?? []) {
      const look = { type, team, damaged: health <= STRUCTURES[type].health / 2 };
      structures.set(`${view.origin.x + x},${view.origin.y + y}`, look);
    }
    const looks = (look?: StructureLook) => (look ? `${look.type}${look.team}${look.damaged}` : "");
    const changed: [number, number][] = [];
    for (const key of new Set([...before.keys(), ...structures.keys()])) {
      if (looks(before.get(key)) === looks(structures.get(key))) continue;
      const [x, y] = key.split(",").map(Number);
      changed.push([x, y - 1], [x, y], [x, y + 1]);
    }
    return changed;
  }

  // Células da visão do mapa que mudaram desde a última (e as de cima e de baixo,
  // cujas bordas dependem delas). Visão igual: nenhuma. Antes, toda célula à vista
  // era conferida a cada view (o mapa inteiro, com o "ver tudo" ligado).
  let lastSight: string[] | undefined;
  // Como cada célula da memória estava da última vez: nova ou mudada (be58: os blocos
  // que voltam depois de um ponto) é conferida, mesmo longe da janela.
  const remembered = new Map<string, string>();
  let lastExplored: Explored | undefined;
  function newlyExplored(explored: Explored): [number, number][] {
    const cells: [number, number][] = [];
    if (explored === lastExplored) return cells;
    lastExplored = explored;
    for (const [key, char] of explored) {
      if (remembered.get(key) === char) continue;
      remembered.set(key, char);
      const [x, y] = key.split(",").map(Number);
      cells.push([x, y - 1], [x, y], [x, y + 1]);
    }
    return cells;
  }
  function changedSight(sightRows: string[] | undefined): [number, number][] {
    const cells: [number, number][] = [];
    if (sightRows === lastSight) return cells;
    sightRows?.forEach((row, y) => {
      const before = lastSight?.[y];
      if (row === before) return;
      for (let x = 0; x < row.length; x++) {
        if (row[x] === before?.[x] || (row[x] === " " && before === undefined)) continue;
        cells.push([x, y - 1], [x, y], [x, y + 1]);
      }
    });
    lastSight = sightRows;
    return cells;
  }

  function surfaceFor(x: number, y: number) {
    const cx = Math.floor(x / CHUNK_CELLS);
    const cy = Math.floor(y / CHUNK_CELLS);
    const key = chunkKey(cx, cy);
    let surface = chunks.get(key);
    if (!surface) {
      surface = createSurface(cx, cy);
      chunks.set(key, surface);
    }
    return { surface, key, left: (x - cx * CHUNK_CELLS) * TILE_PX, top: (y - cy * CHUNK_CELLS) * TILE_PX };
  }

  // Repinta as células indicadas que mudaram. Devolve os pedaços alterados.
  function paintCells(cells: Iterable<[number, number]>, props: (x: number, y: number) => TileArtProps | null): Set<string> {
    const dirty = new Set<string>();
    for (const [x, y] of cells) {
      if (x < 0 || y < 0) continue;
      const next = props(x, y);
      const sig = signature(next);
      const cell = `${x},${y}`;
      if ((painted.get(cell) ?? "") === sig) continue;
      painted.set(cell, sig);
      const { surface, key, left, top } = surfaceFor(x, y);
      surface.ctx.clearRect(left, top, TILE_PX, TILE_PX);
      // Arte em PNG se já carregou; senão, o desenho de reserva em código.
      if (next && !paintTileSprites(surface.ctx as CanvasRenderingContext2D, next, left, top)) paintArt(surface.ctx, tileArt(next), left, top);
      dirty.add(key);
    }
    return dirty;
  }

  return {
    chunks,
    // Uma view nova: confere a janela e uma linha a mais em cima e embaixo
    // (as bordas delas dependem das células da janela). Com `everything`,
    // confere também toda a memória (ao montar a tela no meio da partida).
    sync(view: PlayerView, explored: Explored, everything = false): Set<string> {
      const { known } = knowledge(view, explored);
      const cracked = new Map(view.cracks.map((crack) => [`${view.origin.x + crack.x},${view.origin.y + crack.y}`, crack.stage]));
      const cells: [number, number][] = rememberStructures(view);
      rememberMats(view);
      const height = view.rows.length;
      const width = view.rows[0]?.length ?? 0;
      for (let y = -1; y <= height; y++) {
        for (let x = 0; x < width; x++) cells.push([view.origin.x + x, view.origin.y + y]);
      }
      for (const cell of changedSight(view.sightRows)) cells.push(cell);
      for (const cell of newlyExplored(explored)) cells.push(cell);
      // Cheat "ver tudo": ao ligar, pinta o mapa inteiro; ao desligar, repinta de novo só o que o jogador conhece.
      if ((view.reveal === true) !== wasReveal) {
        for (let y = 0; y < MAP_HEIGHT; y++) for (let x = 0; x < MAP_WIDTH; x++) cells.push([x, y]);
      }
      wasReveal = view.reveal === true;
      if (!yard && view.miner) {
        yard = view.miner.area;
        for (let y = yard.y; y < yard.y + yard.h; y++) for (let x = yard.x; x < yard.x + yard.w; x++) cells.push([x, y]);
      }
      if (everything) {
        for (const key of explored.keys()) {
          const [x, y] = key.split(",").map(Number);
          cells.push([x, y]);
        }
      }
      return paintCells(cells, (x, y) => {
        const props = tilePropsAt(known, x, y, cracked.get(`${x},${y}`));
        const structure = structures.get(`${x},${y}`);
        const mat = mats.get(`${x},${y}`);
        const inside = yard !== null && inYard(yard, x, y);
        const bare = (view.houses ?? []).some((house) => inHouse(house, x, y));
        return props && (structure || mat || inside || bare) ? { ...props, structure, mat, yard: inside, bare } : props;
      });
    },
  };
}

export type MapChunks = ReturnType<typeof createMapChunks>;
