import { memo } from "react";
import { CaveTile, type TileKind } from "@/app/components/cave/cave-tile";
import type { Visibility } from "@/app/lib/cave-light";
import { cellKey, type Explored } from "@/app/lib/explored";
import type { CellChar, PlayerView, Position } from "@/app/types/cave";

const TILE_KIND: Partial<Record<CellChar, TileKind>> = { "#": "wall", X: "rock", ".": "floor", r: "floor", b: "floor" };
const isStone = (char: CellChar | undefined) => char === "#" || char === "X";

// O que o jogador sabe de cada célula do mapa: o que vê agora ou o que lembra.
export function knowledge(view: PlayerView, explored: Explored) {
  const { origin } = view;
  const visibleChar = (x: number, y: number): CellChar | undefined => {
    const char = view.rows[y - origin.y]?.[x - origin.x];
    return char && char !== " " ? (char as CellChar) : undefined;
  };
  const known = (x: number, y: number) => visibleChar(x, y) ?? explored.get(cellKey(x, y));
  const visibility = (x: number, y: number): Visibility => {
    if (visibleChar(x, y)) return "visivel";
    return explored.has(cellKey(x, y)) ? "explorado" : "desconhecido";
  };
  return { known, visibility };
}

// Cada bloco só é desenhado de novo quando o que ele mostra muda (tipo, lugar no
// mapa, bordas, rachadura).
const MemoCaveTile = memo(CaveTile);

type TileProps = { at: Position; known: (x: number, y: number) => CellChar | undefined; cracked?: boolean };

// Desenho da célula (x, y) do mapa, com bordas e sombras que dependem dos vizinhos.
// Chão da base: a bandeira do time é desenhada por cima (be14).
const FLAG_TEAM: Partial<Record<CellChar, "vermelho" | "azul">> = { r: "vermelho", b: "azul" };

export function Tile({ at, known, cracked = false }: TileProps) {
  const char = known(at.x, at.y) as CellChar;
  const kind = TILE_KIND[char];
  if (!kind) return null;
  const above = known(at.x, at.y - 1);
  const below = known(at.x, at.y + 1);
  const stone = kind !== "floor";
  return (
    <MemoCaveTile
      kind={kind}
      x={at.x}
      y={at.y}
      front={stone && below !== undefined && !isStone(below)}
      rim={stone && above !== undefined && !isStone(above)}
      shadow={!stone && isStone(above)}
      cracked={cracked}
      flag={FLAG_TEAM[char]}
    />
  );
}

