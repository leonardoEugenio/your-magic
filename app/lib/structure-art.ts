import type { ArtNode } from "@/app/lib/tile-art";
import type { Team } from "@/app/types/room";
import { STRUCTURES, type StructureType } from "@/app/types/structure";

// Registro de arte das construções, pela chave de arte de cada tipo
// (STRUCTURES[tipo].art). Hoje cada chave desenha uma arte genérica em
// pixel art (tile de 16 × 16); quando as texturas chegarem, é aqui que cada
// chave passa a usar a sua imagem — as regras e o resto do desenho não mudam.

export type StructureLook = { type: StructureType; team: Team; damaged: boolean };

const TEAM_COLOR: Record<Team, string> = { vermelho: "#c0392b", azul: "#2f6fb5" };
const INK = "#1c1326";

const rect = (x: number, y: number, width: number, height: number, fill: string, opacity?: number): ArtNode => ({
  tag: "rect",
  attrs: { x, y, width, height, fill, opacity },
});

type Painter = (team: Team) => ArtNode[];

// Muro: blocos de pedra clara assentados, com a faixa do time no topo.
const wall: Painter = (team) => [
  rect(0, 0, 16, 16, INK),
  rect(1, 1, 14, 14, "#8d8696"),
  rect(1, 1, 14, 2, TEAM_COLOR[team]),
  rect(1, 7, 14, 1, INK),
  rect(1, 11, 14, 1, INK),
  rect(5, 3, 1, 4, INK),
  rect(10, 8, 1, 3, INK),
  rect(4, 12, 1, 3, INK),
  rect(1, 3, 14, 1, "#b3adbb"),
];

// Portão: tábuas de madeira com ferragens e a faixa do time.
const gate: Painter = (team) => [
  rect(0, 0, 16, 16, INK),
  rect(1, 1, 14, 14, "#8a5a2b"),
  rect(1, 1, 14, 2, TEAM_COLOR[team]),
  rect(5, 3, 1, 12, "#5e3b1a"),
  rect(10, 3, 1, 12, "#5e3b1a"),
  rect(1, 6, 14, 1, "#3d2a18"),
  rect(1, 11, 14, 1, "#3d2a18"),
  rect(12, 8, 2, 2, "#d9cfe6"),
];

const ART: Record<string, Painter> = { "structure/muro": wall, "structure/portao": gate };

// Rachaduras por cima quando a construção já perdeu metade da vida.
const DAMAGE: ArtNode[] = [rect(6, 4, 2, 1, INK), rect(7, 5, 1, 2, INK), rect(8, 7, 2, 1, INK), rect(9, 8, 1, 3, INK)];

export function structureArt({ type, team, damaged }: StructureLook): ArtNode[] {
  const nodes = ART[STRUCTURES[type].art](team);
  return damaged ? [...nodes, ...DAMAGE] : nodes;
}
