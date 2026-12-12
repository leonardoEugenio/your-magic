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

// Parede da casa: tijolos de barro, mais grossa que o muro.
const houseWall: Painter = (team) => [
  rect(0, 0, 16, 16, INK),
  rect(1, 1, 14, 14, "#9c6b4e"),
  rect(1, 5, 14, 1, "#6e4632"),
  rect(1, 10, 14, 1, "#6e4632"),
  rect(5, 1, 1, 4, "#6e4632"),
  rect(11, 6, 1, 4, "#6e4632"),
  rect(4, 11, 1, 4, "#6e4632"),
  rect(1, 1, 14, 1, TEAM_COLOR[team], 0.8),
];

// Porta da casa: moldura dourada com a faixa do time no alto, lanternas acesas
// nos quatro cantos e tábuas escuras no meio. É a peça mais chamativa da casa,
// para dar para achar a entrada de longe.
const door: Painter = (team) => [
  rect(0, 0, 16, 16, INK),
  rect(1, 1, 14, 14, "#e8c547"),
  rect(3, 2, 10, 13, "#4a2e16"),
  rect(3, 2, 10, 2, TEAM_COLOR[team]),
  rect(7, 4, 1, 11, "#2e1b0c"),
  rect(10, 8, 2, 2, "#e8c547"),
  rect(1, 1, 2, 2, "#fff3b0"),
  rect(13, 1, 2, 2, "#fff3b0"),
  rect(1, 13, 2, 2, "#fff3b0"),
  rect(13, 13, 2, 2, "#fff3b0"),
];

// Tapete na frente da porta (sobre o chão, do lado de fora): borda na cor do
// time e miolo claro, marcando por onde se entra.
export function matArt(team: Team): ArtNode[] {
  return [
    rect(1, 3, 14, 10, INK),
    rect(2, 4, 12, 8, TEAM_COLOR[team]),
    rect(4, 6, 8, 4, "#f0d9a8"),
    rect(7, 7, 2, 2, TEAM_COLOR[team]),
  ];
}

// Escada: degraus de madeira subindo.
const stairs: Painter = () => [
  rect(0, 0, 16, 16, "#3b2a4f"),
  rect(2, 2, 12, 2, "#a77b4f"),
  rect(2, 6, 12, 2, "#a77b4f"),
  rect(2, 10, 12, 2, "#a77b4f"),
  rect(2, 14, 12, 2, "#a77b4f"),
  rect(1, 1, 1, 15, "#6e4f30"),
  rect(14, 1, 1, 15, "#6e4f30"),
];

// Torre de Vigia (desenho de reserva): a entrada é uma escada de madeira e a plataforma, um bloco de toras.
const towerEntrance: Painter = () => [
  rect(0, 0, 16, 16, "#6e4f30"),
  rect(2, 2, 12, 2, "#a77b4f"),
  rect(2, 6, 12, 2, "#a77b4f"),
  rect(2, 10, 12, 2, "#a77b4f"),
  rect(1, 1, 1, 15, "#3b2a4f"),
  rect(14, 1, 1, 15, "#3b2a4f"),
];
const towerPlatform: Painter = (team) => [
  rect(0, 0, 16, 16, INK),
  rect(1, 1, 14, 14, "#a77b4f"),
  rect(1, 1, 14, 3, TEAM_COLOR[team]),
  rect(3, 6, 2, 8, "#6e4f30"),
  rect(11, 6, 2, 8, "#6e4f30"),
  rect(6, 6, 4, 4, "#e8c547"),
];

// be39: a torreta (reserva até a arte carregar; por cima vai o sprite de turret-scene.ts).
const turret: Painter = (team) => [
  rect(1, 2, 14, 13, INK),
  rect(2, 3, 12, 11, "#8b93a7"),
  rect(2, 5, 12, 2, TEAM_COLOR[team]),
  rect(6, 7, 4, 4, "#3f3a52"),
  rect(10, 8, 5, 2, "#c9cfdb"),
];

// Armazém (reserva até a arte carregar): caixote de madeira com a faixa do time e um barril de metal ao lado.
const warehouse: Painter = (team) => [
  rect(1, 6, 10, 9, INK),
  rect(2, 7, 8, 7, "#a46c3a"),
  rect(2, 7, 8, 2, "#d89e5e"),
  rect(2, 10, 8, 2, TEAM_COLOR[team]),
  rect(11, 6, 4, 9, INK),
  rect(12, 7, 2, 7, "#b8c4d8"),
];

// be61: o armazém por consertar (reserva): o caixote aberto, tábuas soltas e o barril tombado.
const brokenWarehouse: Painter = (team) => [
  rect(1, 10, 9, 5, INK),
  rect(2, 11, 7, 3, "#6e4f30"),
  rect(2, 12, 3, 1, TEAM_COLOR[team]),
  rect(3, 7, 2, 3, "#a46c3a"),
  rect(7, 8, 4, 1, "#a46c3a"),
  rect(9, 12, 6, 3, INK),
  rect(10, 13, 4, 1, "#7d8799"),
];

// Loja da casa (reserva até a arte carregar): balcão de madeira com o toldo na cor do time.
const shop: Painter = (team) => [
  rect(1, 1, 14, 14, INK),
  rect(2, 2, 12, 4, TEAM_COLOR[team]),
  rect(2, 8, 12, 6, "#a46c3a"),
  rect(2, 8, 12, 1, "#d89e5e"),
  rect(7, 6, 2, 2, "#f2c24a"),
];

const ART: Record<string, Painter> = {
  "structure/armazem": warehouse,
  "structure/armazem_quebrado": brokenWarehouse,
  "structure/loja": shop,
  "structure/muro": wall,
  "structure/portao": gate,
  "structure/parede_casa": houseWall,
  "structure/porta": door,
  "structure/escada": stairs,
  "structure/torre_entrada": towerEntrance,
  "structure/torre_plataforma": towerPlatform,
  "structure/torreta": turret,
};

// Rachaduras por cima quando a construção já perdeu metade da vida.
const DAMAGE: ArtNode[] = [rect(6, 4, 2, 1, INK), rect(7, 5, 1, 2, INK), rect(8, 7, 2, 1, INK), rect(9, 8, 1, 3, INK)];

export function structureArt({ type, team, damaged }: StructureLook): ArtNode[] {
  const nodes = ART[STRUCTURES[type].art](team);
  return damaged ? [...nodes, ...DAMAGE] : nodes;
}
