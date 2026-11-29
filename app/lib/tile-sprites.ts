import { zoneAt } from "@/app/game/blocks";
import { cellHash } from "@/app/lib/cave-art";
import { buildingSheet, drawFrame, SHEETS, spritesReady, type Sheet } from "@/app/lib/sprites";
import type { TileArtProps, TileKind } from "@/app/lib/tile-art";
import { MAP_WIDTH } from "@/app/types/cave";
import type { StructureType } from "@/app/types/structure";

// Pinta uma célula do mapa com a arte em PNG (spritesheets da skill
// pixel-art). Escolhe o quadro pelos mesmos casos do desenho em código
// (tile-art.ts): parede com chão embaixo (frente), com chão em cima (borda),
// rachada, chão sob parede (sombra) e assim por diante.

const DECOR = ["deco-cristal", "deco-cogumelo", "deco-ossos", "deco-pedras"];
// Parte do chão que ganha um enfeite (cristal, cogumelo, ossos, pedras).
const DECOR_PERCENT = 9;

// Quadro da pedra (parede, rocha ou pedra escura) para os quatro casos de borda.
function stoneFrame(prefix: string, front: boolean, rim: boolean): string {
  const suffix = `${rim ? "-borda" : ""}${front ? "-frente" : ""}`;
  return `${prefix}${suffix}`;
}

const STONE_PREFIX: Partial<Record<TileKind, string>> = { wall: "parede", rock: "rocha", dark: "escuro" };

const STRUCTURE_FRAME: Record<StructureType, [string, string]> = {
  muro: ["muro", "muro-rachado"],
  portao: ["portao", "portao-rachado"],
  parede_casa: ["parede-casa", "parede-casa-rachada"],
  porta: ["porta", "porta-rachada"],
  escada: ["escada", "escada"],
};

function paintFloor(ctx: CanvasRenderingContext2D, props: TileArtProps, left: number, top: number) {
  const { x, y, shadow, flag, mat, structure } = props;
  drawFrame(ctx, SHEETS.tiles, shadow ? "chao-sombra" : `chao-${cellHash(x, y, 7) % 4}`, left, top);
  const plain = !shadow && !flag && !mat && !structure;
  if (plain && cellHash(x, y, 31) % 100 < DECOR_PERCENT) drawFrame(ctx, SHEETS.tiles, DECOR[cellHash(x, y, 32) % DECOR.length], left, top);
}

// Minério na zona do meio fica sobre a pedra escura; nas outras, sobre a parede.
function stonePrefix(kind: TileKind, x: number): string {
  if (kind !== "ore") return STONE_PREFIX[kind] ?? "parede";
  return zoneAt({ width: MAP_WIDTH }, x) === "meio" ? "escuro" : "parede";
}

function paintStone(ctx: CanvasRenderingContext2D, props: TileArtProps, left: number, top: number) {
  const { kind, x, y, front = false, rim = false, cracked } = props;
  const prefix = stonePrefix(kind, x);
  // A rocha não tem versão com borda clara.
  drawFrame(ctx, SHEETS.tiles, stoneFrame(prefix, front, prefix === "rocha" ? false : rim), left, top);
  if (kind === "ore") drawFrame(ctx, SHEETS.tiles, `veios-minerio-${cellHash(x, y, 40) % 2}`, left, top);
  if (cracked && kind === "wall") drawFrame(ctx, SHEETS.tiles, "parede-rachada", left, top);
}

// Pinta a célula. Devolve false se a arte em PNG ainda não está pronta (quem
// chama usa o desenho de reserva).
export function paintTileSprites(ctx: CanvasRenderingContext2D, props: TileArtProps, left: number, top: number): boolean {
  if (!spritesReady()) return false;
  ctx.imageSmoothingEnabled = false;
  if (props.kind === "floor") paintFloor(ctx, props, left, top);
  else if (props.kind === "miner") drawFrame(ctx, SHEETS.tiles, "minerador", left, top);
  else paintStone(ctx, props, left, top);

  const { mat, structure } = props;
  if (mat && props.kind === "floor") drawFrame(ctx, buildingSheet(mat), "tapete", left, top);
  if (structure) {
    const [whole, cracked]: [string, string] = STRUCTURE_FRAME[structure.type];
    const source: Sheet = buildingSheet(structure.team);
    drawFrame(ctx, source, structure.damaged ? cracked : whole, left, top);
  }
  return true;
}
