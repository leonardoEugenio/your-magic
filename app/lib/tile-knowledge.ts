import type { Visibility } from "@/app/lib/cave-light";
import { cellKey, type Explored } from "@/app/lib/explored";
import type { FlagTeam, TileArtProps, TileKind } from "@/app/lib/tile-art";
import type { CellChar, PlayerView } from "@/app/types/cave";

const TILE_KIND: Partial<Record<CellChar, TileKind>> = { "#": "wall", D: "dark", i: "ore", M: "miner", S: "scrap", X: "rock", ".": "floor", r: "floor", b: "floor" };
// Chão da base: a bandeira do time é desenhada por cima (be14).
const FLAG_TEAM: Partial<Record<CellChar, FlagTeam>> = { r: "vermelho", b: "azul" };
const isStone = (char: CellChar | undefined) => char === "#" || char === "X" || char === "D" || char === "i";

export type Known = (x: number, y: number) => CellChar | undefined;

// O que o jogador sabe de cada célula do mapa: o que vê agora ou o que lembra.
export function knowledge(view: PlayerView, explored: Explored) {
  const { origin } = view;
  const visibleChar = (x: number, y: number): CellChar | undefined => {
    const sightChar = view.sightRows?.[y]?.[x];
    if (sightChar && sightChar !== " ") return sightChar as CellChar;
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
// `crackStage`: estágio da rachadura do bloco (0 = inteiro).
export function tilePropsAt(known: Known, x: number, y: number, crackStage = 0): TileArtProps | null {
  const char = known(x, y);
  const kind = char && TILE_KIND[char];
  if (!char || !kind) return null;
  const above = known(x, y - 1);
  const below = known(x, y + 1);
  const stone = kind !== "floor" && kind !== "miner" && kind !== "scrap";
  return {
    kind,
    x,
    y,
    front: stone && below !== undefined && !isStone(below),
    rim: stone && above !== undefined && !isStone(above),
    shadow: !stone && isStone(above),
    cracked: crackStage > 0,
    crackStage: crackStage > 0 ? crackStage : undefined,
    flag: FLAG_TEAM[char],
  };
}
