import { zoneAt } from "@/app/game/blocks";
import { isLamp, lampColor } from "@/app/game/scrap-yard";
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
const DECOR_PERCENT = 2.25;

// Quadro da pedra (parede, rocha ou pedra escura) para os quatro casos de borda.
function stoneFrame(prefix: string, front: boolean, rim: boolean): string {
  const suffix = `${rim ? "-borda" : ""}${front ? "-frente" : ""}`;
  return `${prefix}${suffix}`;
}

const STONE_PREFIX: Partial<Record<TileKind, string>> = { wall: "parede", rock: "rocha", dark: "escuro" };

// A Torre de Vigia não vira tile: é um sprite alto, desenhado pela cena da torre (tower-scene.ts).
export const STRUCTURE_FRAME: Partial<Record<StructureType, [string, string]>> = {
  muro: ["muro", "muro-rachado"],
  portao: ["portao", "portao-rachado"],
  parede_casa: ["parede-casa", "parede-casa-rachada"],
  porta: ["porta", "porta-rachada"],
  escada: ["escada", "escada"],
  armazem: ["armazem", "armazem"],
  armazem_quebrado: ["armazem-quebrado", "armazem-quebrado"],
  loja: ["loja", "loja"],
};

function paintFloor(ctx: CanvasRenderingContext2D, props: TileArtProps, left: number, top: number) {
  const { x, y, shadow, flag, mat, structure, bare } = props;
  // Dentro da casa o piso é de pedra (be61); fora, o chão da caverna.
  const ground = bare ? "piso-casa" : "chao";
  drawFrame(ctx, SHEETS.tiles, shadow ? `${ground}-sombra` : `${ground}-${cellHash(x, y, 7) % 4}`, left, top);
  const plain = !shadow && !flag && !mat && !structure && !bare;
  if (plain && cellHash(x, y, 31) % 100 < DECOR_PERCENT) drawFrame(ctx, SHEETS.tiles, DECOR[cellHash(x, y, 32) % DECOR.length], left, top);
}

// Ferro-velho da mineradora: chão de sucata com enfeites; "S" é um obstáculo
// (poste de luz ou monte de sucata) e "M" fica sob a mineradora (desenhada à parte).
const SCRAP_DECOR_PERCENT = 8;

function paintScrapFloor(ctx: CanvasRenderingContext2D, props: TileArtProps, left: number, top: number) {
  const { x, y, shadow, kind } = props;
  if (shadow) drawFrame(ctx, SHEETS.tiles, "chao-sombra", left, top);
  else drawFrame(ctx, SHEETS.sucata, `sucata-chao-${cellHash(x, y, 7) % 4}`, left, top);
  if (kind === "scrap") {
    const lamp = isLamp(x, y);
    drawFrame(ctx, SHEETS.sucata, lamp ? `sucata-lampada-${lampColor(x, y)}` : `sucata-obs-${cellHash(x, y, 9) % 4}`, left, top);
  } else if (kind === "floor" && !shadow && cellHash(x, y, 33) % 100 < SCRAP_DECOR_PERCENT) {
    drawFrame(ctx, SHEETS.sucata, `sucata-deco-${cellHash(x, y, 34) % 6}`, left, top);
  }
}

function stonePrefix(kind: TileKind): string {
  return STONE_PREFIX[kind] ?? "parede";
}

// Quadro do bloco de minério: sobre a pedra escura na zona do meio, sobre a parede nas outras; 2 variações pela posição.
function orePrefix(x: number, y: number): string {
  const stone = zoneAt({ width: MAP_WIDTH }, x) === "meio" ? "minerio-escuro" : "minerio";
  return `${stone}-${cellHash(x, y, 40) % 2}`;
}

function paintStone(ctx: CanvasRenderingContext2D, props: TileArtProps, left: number, top: number) {
  const { kind, x, y, front = false, rim = false, cracked, crackStage = 1 } = props;
  // Minério é um bloco próprio (pedra e manchas azuis na mesma textura), com 2 variações pela posição.
  const prefix = kind === "ore" ? orePrefix(x, y) : stonePrefix(kind);
  // A rocha não tem versão com borda clara.
  drawFrame(ctx, SHEETS.tiles, stoneFrame(prefix, front, prefix === "rocha" ? false : rim), left, top);
  if (cracked && kind === "wall") drawFrame(ctx, SHEETS.tiles, "parede-rachada", left, top);
  // Bloco escuro: a rachadura cresce a cada estágio de vida perdida (be27).
  if (cracked && kind === "dark") drawFrame(ctx, SHEETS.tiles, `escuro-rachado-${crackStage}`, left, top);
}

// Pinta a célula. Devolve false se a arte em PNG ainda não está pronta (quem
// chama usa o desenho de reserva).
export function paintTileSprites(ctx: CanvasRenderingContext2D, props: TileArtProps, left: number, top: number): boolean {
  if (!spritesReady()) return false;
  ctx.imageSmoothingEnabled = false;
  const { kind, yard, flag, mat, structure } = props;
  if (kind === "scrap" || kind === "miner" || (kind === "floor" && yard && !flag && !mat && !structure)) paintScrapFloor(ctx, props, left, top);
  else if (kind === "floor") paintFloor(ctx, props, left, top);
  else paintStone(ctx, props, left, top);

  if (mat && props.kind === "floor") drawFrame(ctx, buildingSheet(mat), "tapete", left, top);
  if (structure) {
    const frames = STRUCTURE_FRAME[structure.type];
    const source: Sheet = buildingSheet(structure.team);
    if (frames) drawFrame(ctx, source, structure.damaged ? frames[1] : frames[0], left, top);
  }
  return true;
}
