import { blocksSight } from "@/app/game/blocks";
import { blocksSightAt, sightBlockers } from "@/app/game/structures";
import type { Cave, CellChar, Position, ViewChar } from "@/app/types/cave";

const HIDDEN: ViewChar = " ";

function cellAt(cave: Cave, x: number, y: number): CellChar | null {
  const { width, height, cells } = cave.map;
  if (x < 0 || y < 0 || x >= width || y >= height) return null;
  return cells[y * width + x];
}

// Parede, rocha ou construção que tapa a visão (a escada não tapa).
function opaque(cave: Cave, x: number, y: number): boolean {
  const cell = cellAt(cave, x, y);
  return cell === null || blocksSight(cell) || blocksSightAt(cave, x, y);
}

// Percorre a linha reta célula a célula (Bresenham) sem montar lista de pontos. `blocks` diz se uma
// célula tapa a visão: a regra é uma só para a torreta, para as quinas e para a visão do mapa.
function clearLine(from: Position, to: Position, blocks: (x: number, y: number) => boolean): boolean {
  const dx = Math.abs(to.x - from.x);
  const dy = Math.abs(to.y - from.y);
  const stepX = from.x < to.x ? 1 : -1;
  const stepY = from.y < to.y ? 1 : -1;
  let error = dx - dy;
  let x = from.x;
  let y = from.y;
  while (x !== to.x || y !== to.y) {
    const previousX = x;
    const previousY = y;
    const doubled = 2 * error;
    if (doubled > -dy) {
      error -= dy;
      x += stepX;
    }
    if (doubled < dx) {
      error += dx;
      y += stepY;
    }
    const isTarget = x === to.x && y === to.y;
    if (!isTarget) {
      if (blocks(x, y)) return false;
    }
    // Uma parede alvo aparece; duas paredes adjacentes vedam a quina atrás delas. A exceção
    // vale só para o último passo (a própria parede alvo): uma parede mais longe, atrás de
    // uma quina fechada, continua escondida mesmo com o bloco do meio quebrado.
    // (A parede alvo só é consultada aqui, quando a regra precisa dela.)
    if (x !== previousX && y !== previousY && !(isTarget && blocks(to.x, to.y))) {
      if (blocks(x, previousY) && blocks(previousX, y)) return false;
    }
  }
  return true;
}

export function hasLineOfSight(cave: Cave, from: Position, to: Position): boolean {
  return clearLine(from, to, (x, y) => opaque(cave, x, y));
}

// Grade do que tapa a visão (1 = tapa), a mesma para todos os jogadores da caverna: só é montada de novo
// quando o mapa (`version`) ou as construções que tapam a visão mudam.
type SightGrid = { version: number; blockers: string; grid: Uint8Array };
const sightGrids = new WeakMap<Cave, SightGrid>();

function sightGrid(cave: Cave): Uint8Array {
  const { width, height } = cave.map;
  const version = cave.map.version ?? 0;
  const blockers = sightBlockers(cave);
  const saved = sightGrids.get(cave);
  if (saved && saved.version === version && saved.blockers === blockers) return saved.grid;
  const grid = new Uint8Array(width * height);
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) grid[y * width + x] = opaque(cave, x, y) ? 1 : 0;
  sightGrids.set(cave, { version, blockers, grid });
  return grid;
}

// O mapa inteiro visto de `origin`. As 9 600 linhas só leem a grade pronta (sightGrid): o resultado é o
// mesmo de traçar com `opaque`, e sai mais rápido. `toChar` troca o caractere de cada célula visível.
// `consulted` (opcional) recebe 1 em cada célula cuja grade as linhas leram: se uma célula não lida muda,
// o resultado não muda (a não ser que ela esteja à vista, porque aí o caractere dela aparece).
export function visibleMapRows(cave: Cave, origin: Position, toChar: (cell: CellChar) => string = (cell) => cell, consulted?: Uint8Array): string[] {
  const { width, height, cells } = cave.map;
  const grid = sightGrid(cave);
  const blocks = (x: number, y: number) => {
    if (x < 0 || y < 0 || x >= width || y >= height) return true;
    const index = y * width + x;
    if (consulted) consulted[index] = 1;
    return grid[index] === 1;
  };
  const rows: string[] = [];
  const chars: string[] = new Array(width);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) chars[x] = clearLine(origin, { x, y }, blocks) ? toChar(cells[y * width + x]) : HIDDEN;
    rows.push(chars.join(""));
  }
  return rows;
}

export function mapCell(cave: Cave, x: number, y: number): CellChar | null {
  return cellAt(cave, x, y);
}
