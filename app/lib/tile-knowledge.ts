import { CORRIDOR_LIGHT_RADIUS, type Visibility } from "@/app/lib/cave-light";
import { cellKey, type Explored } from "@/app/lib/explored";
import type { FlagTeam, TileArtProps, TileKind } from "@/app/lib/tile-art";
import type { CellChar, PlayerView } from "@/app/types/cave";

const TILE_KIND: Partial<Record<CellChar, TileKind>> = { "#": "wall", X: "rock", ".": "floor", r: "floor", b: "floor" };
// Chão da base: a bandeira do time é desenhada por cima (be14).
const FLAG_TEAM: Partial<Record<CellChar, FlagTeam>> = { r: "vermelho", b: "azul" };
const isStone = (char: CellChar | undefined) => char === "#" || char === "X";

export type Known = (x: number, y: number) => CellChar | undefined;

// A memória só ganha luz extra se houver um trecho longo e reto, conhecido,
// com paredes laterais. Aceita corredores de uma ou três células de largura.
export function straightCorridorTo(known: Known, from: { x: number; y: number }, to: { x: number; y: number }): boolean {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const distance = Math.abs(dx) + Math.abs(dy);
  if (distance <= 9 || distance > CORRIDOR_LIGHT_RADIUS || (dx !== 0 && dy !== 0)) return false;

  const stepX = Math.sign(dx);
  const stepY = Math.sign(dy);
  const horizontal = dy === 0;
  const corridorCells: boolean[] = [];
  for (let i = 1; i < distance; i++) {
    const x = from.x + stepX * i;
    const y = from.y + stepY * i;
    const cell = known(x, y);
    if (!cell || isStone(cell)) return false;

    const boundedAtWidth = (width: number) => {
      const sideA = horizontal ? known(x, y - width) : known(x - width, y);
      const sideB = horizontal ? known(x, y + width) : known(x + width, y);
      if (!isStone(sideA) || !isStone(sideB)) return false;
      for (let offset = 1; offset < width; offset++) {
        const a = horizontal ? known(x, y - offset) : known(x - offset, y);
        const b = horizontal ? known(x, y + offset) : known(x + offset, y);
        if (!a || !b || isStone(a) || isStone(b)) return false;
      }
      return true;
    };
    corridorCells.push(boundedAtWidth(1) || boundedAtWidth(2));
  }

  for (let start = 0; start < corridorCells.length;) {
    if (!corridorCells[start]) {
      start++;
      continue;
    }
    let end = start;
    while (end < corridorCells.length && corridorCells[end]) end++;
    const length = end - start;
    if (length >= 3 && start <= 3 && corridorCells.length - end <= 3) return true;
    start = end;
  }
  return false;
}

// O que o jogador sabe de cada célula do mapa: o que vê agora ou o que lembra.
export function knowledge(view: PlayerView, explored: Explored) {
  const { origin } = view;
  const visibleChar = (x: number, y: number): CellChar | undefined => {
    const char = view.rows[y - origin.y]?.[x - origin.x];
    return char && char !== " " ? (char as CellChar) : undefined;
  };
  const known: Known = (x, y) => visibleChar(x, y) ?? explored.get(cellKey(x, y));
  const visibility = (x: number, y: number): Visibility => {
    if (visibleChar(x, y)) return "visivel";
    return explored.has(cellKey(x, y)) ? "explorado" : "desconhecido";
  };
  return { known, visibility };
}

// Como desenhar a célula (x, y) do mapa — bordas e sombras dependem dos
// vizinhos de cima e de baixo. `null`: célula desconhecida (fica preta).
export function tilePropsAt(known: Known, x: number, y: number, cracked = false): TileArtProps | null {
  const char = known(x, y);
  const kind = char && TILE_KIND[char];
  if (!char || !kind) return null;
  const above = known(x, y - 1);
  const below = known(x, y + 1);
  const stone = kind !== "floor";
  return {
    kind,
    x,
    y,
    front: stone && below !== undefined && !isStone(below),
    rim: stone && above !== undefined && !isStone(above),
    shadow: !stone && isStone(above),
    cracked,
    flag: FLAG_TEAM[char],
  };
}
