import { zoneAt } from "@/app/game/blocks";
import { blockSeam, cellHash, pebblesAt, wallTone, type Pebble } from "@/app/lib/cave-art";
import { matArt, structureArt, type StructureLook } from "@/app/lib/structure-art";
import { MAP_WIDTH } from "@/app/types/cave";

// Arte de uma célula da caverna em pixel art (tile de 16 × 16 unidades), como
// DADOS: uma árvore de grupos, retângulos e caminhos. A mesma árvore vira o SVG
// (cave-tile.tsx) e é pintada na textura do mapa do PixiJS (tile-paint.ts) —
// uma fonte só para a arte. `x`/`y` são a posição ABSOLUTA no mapa: a arte de
// cada célula é sempre a mesma.

export type TileKind = "floor" | "wall" | "rock" | "dark" | "ore" | "miner" | "scrap";
export type FlagTeam = "vermelho" | "azul";

type Attrs = Record<string, string | number | undefined>;
export type ArtNode =
  | { tag: "g"; attrs: Attrs; children: ArtNode[] }
  | { tag: "rect"; attrs: Attrs }
  | { tag: "path"; attrs: Attrs };

export type TileArtProps = {
  // Construção em cima do chão (fase A): desenhada por cima de tudo.
  structure?: StructureLook;
  kind: TileKind;
  // Chão do ferro-velho da mineradora.
  yard?: boolean;
  // Dentro da casa: sem enfeites.
  bare?: boolean;
  x: number;
  y: number;
  // Parede com chão logo abaixo: mostra a face da frente (profundidade).
  front?: boolean;
  // Parede com chão logo acima: borda clara no alto, separando do chão.
  rim?: boolean;
  // Chão com parede logo acima: sombra discreta da parede.
  shadow?: boolean;
  // Parede que já levou golpe e segue de pé (be11): rachaduras por cima.
  cracked?: boolean;
  // Estágio da rachadura (1 a 4): o bloco escuro tem um sprite por estágio (be27).
  crackStage?: number;
  // Chão da base: bandeira desenhada por cima, na cor do time (be14).
  flag?: FlagTeam;
  // Tapete na frente da porta da casa (fase B): só em célula de chão.
  mat?: FlagTeam;
};

type StonePalette = { ink: string; top: [string, string, string]; light: string; front: string; frontShade: string };

// Paleta da design.md: parede roxa; rocha da borda bem mais escura.
const WALL: StonePalette = {
  ink: "#1c1326",
  top: ["#7a5c9c", "#725594", "#8163a3"],
  light: "#ab8fce",
  front: "#4a3563",
  frontShade: "#33243f",
};
const ROCK: StonePalette = {
  ink: "#0f0a14",
  top: ["#2a1f36", "#271c32", "#2e223b"],
  light: "#3d2e4d",
  front: "#1f1729",
  frontShade: "#170f1f",
};

// Bloco escuro da zona do meio (be19): cinza-azulado bem escuro, distinto da
// parede roxa e da rocha da borda.
const DARK: StonePalette = {
  ink: "#05080d",
  top: ["#1b2430", "#18212c", "#1e2835"],
  light: "#2f3d4f",
  front: "#121923",
  frontShade: "#0b1018",
};
const ORE_VEIN = { body: "#62e4ff", light: "#e6fdff", shadow: "#2848b0" };
const MINER = { body: "#8d99a8", light: "#c3ccd6", shade: "#556070", ink: "#10161d", drill: "#e8b84a", drillShade: "#9a6f1c" };

const FLOOR = "#3b2a4f";
const FLOOR_LIGHT = "#46335d";
const FLOOR_DARK = "#322342";
const FLOOR_SHADOW = "#22172d";
const PEBBLE = { body: "#654d84", light: "#8a6fae", shadow: "#1c1326" };
const FLAG_COLOR = { vermelho: { cloth: "#e0453a", shade: "#a02a24" }, azul: { cloth: "#3a8fe0", shade: "#256aa8" } };
const FLAG_POLE = "#d9cfe6";

const rect = (attrs: Attrs): ArtNode => ({ tag: "rect", attrs });
const group = (attrs: Attrs, children: ArtNode[]): ArtNode => ({ tag: "g", attrs, children });

// Desenho do tile, de baixo para cima (ordem de pintura).
export function tileArt({ kind, x, y, front = false, rim = false, shadow = false, cracked = false, flag, mat, structure }: TileArtProps): ArtNode[] {
  const nodes = [baseArt(kind, x, y, front, rim, shadow)];
  if (kind === "ore") nodes.push(oreVeins(x, y));
  if (cracked && (kind === "wall" || kind === "dark")) nodes.push(cracks());
  if (flag && kind === "floor") nodes.push(flagArt(flag));
  if (mat && kind === "floor") nodes.push(...matArt(mat));
  return structure ? [...nodes, ...structureArt(structure)] : nodes;
}

function baseArt(kind: TileKind, x: number, y: number, front: boolean, rim: boolean, shadow: boolean): ArtNode {
  if (kind === "floor" || kind === "scrap") return floor(x, y, shadow);
  if (kind === "miner") return miner(x, y, shadow);
  if (kind === "ore") return stone(x, y, front, rim, zoneAt({ width: MAP_WIDTH }, x) === "meio" ? DARK : WALL, kind);
  return stone(x, y, front, rim, kind === "rock" ? ROCK : kind === "dark" ? DARK : WALL, kind);
}

// Veios de minério ciano (o desenho de reserva; o jogo usa os cristais em PNG) por cima da pedra da zona.
const VEINS: [number, number, number][] = [[3, 3, 3], [4, 4, 2], [9, 2, 2], [10, 3, 3], [6, 8, 3], [7, 9, 2], [11, 9, 2], [3, 11, 2]];

function oreVeins(x: number, y: number): ArtNode {
  const dx = cellHash(x, y, 40) % 2;
  return group(
    { "data-part": "ore-veins" },
    VEINS.flatMap(([vx, vy, w]) => [
      rect({ x: vx + dx, y: vy + 1, width: w, height: 1, fill: ORE_VEIN.shadow }),
      rect({ x: vx + dx, y: vy, width: w, height: 1, fill: ORE_VEIN.body }),
      rect({ x: vx + dx, y: vy, width: 1, height: 1, fill: ORE_VEIN.light }),
    ]),
  );
}

// Máquina sobre o chão: corpo metálico com esteira e uma broca na frente.
function miner(x: number, y: number, shadow: boolean): ArtNode {
  return group({ "data-part": "miner" }, [
    floor(x, y, shadow),
    rect({ x: 2, y: 12, width: 12, height: 3, fill: MINER.ink }),
    rect({ x: 3, y: 13, width: 10, height: 1, fill: MINER.shade }),
    rect({ x: 2, y: 3, width: 12, height: 9, fill: MINER.ink }),
    rect({ x: 3, y: 4, width: 10, height: 7, fill: MINER.body }),
    rect({ x: 3, y: 4, width: 10, height: 1, fill: MINER.light }),
    rect({ x: 3, y: 10, width: 10, height: 1, fill: MINER.shade }),
    rect({ x: 5, y: 6, width: 3, height: 3, fill: MINER.ink }),
    group({ "data-part": "drill" }, [
      rect({ x: 7, y: 11, width: 2, height: 1, fill: MINER.drillShade }),
      rect({ x: 6, y: 12, width: 4, height: 1, fill: MINER.drill }),
      rect({ x: 7, y: 13, width: 2, height: 2, fill: MINER.drillShade }),
    ]),
  ]);
}

function floor(x: number, y: number, shadow: boolean): ArtNode {
  // Textura discreta: quatro pontinhos claros/escuros sempre no mesmo lugar.
  const specks = [0, 1, 2, 3].map((i) => {
    const h = cellHash(x, y, 20 + i);
    return rect({ x: h % 16, y: (h >>> 4) % 16, width: 1, height: 1, fill: i % 2 === 0 ? FLOOR_LIGHT : FLOOR_DARK });
  });
  return group({ "data-part": "floor" }, [
    rect({ width: 16, height: 16, fill: FLOOR }),
    ...specks,
    ...(shadow ? [rect({ "data-part": "wall-shadow", width: 16, height: 2, fill: FLOOR_SHADOW, opacity: 0.8 })] : []),
    ...pebblesAt(x, y).map(pebble),
  ]);
}

const PEBBLE_SIZE: Record<Pebble["size"], [number, number]> = { 1: [2, 1], 2: [3, 2], 3: [4, 3] };

function pebble(p: Pebble): ArtNode {
  const [width, height] = PEBBLE_SIZE[p.size];
  return group({ "data-decor": p.kind, "data-size": p.size }, [
    rect({ x: p.x, y: p.y + 1, width, height, fill: PEBBLE.shadow, opacity: 0.7 }),
    rect({ x: p.x, y: p.y, width, height, fill: PEBBLE.body }),
    rect({ x: p.x, y: p.y, width: 1, height: 1, fill: PEBBLE.light }),
  ]);
}

// Dois andares de blocos de pedra com juntas desencontradas, contorno escuro e
// face de cima mais clara; com chão abaixo, a face da frente fica à mostra.
function stone(x: number, y: number, front: boolean, rim: boolean, palette: StonePalette, kind: TileKind): ArtNode {
  const tone = wallTone(x, y);
  const top = palette.top[tone];
  const seam = blockSeam(x, y);
  // Com face da frente, o topo encolhe para dar lugar a ela.
  const lowerBottom = front ? 10 : 15;
  const blocks = [
    { x: 1, y: 1, w: seam - 1, h: 6 },
    { x: seam + 1, y: 1, w: 14 - seam, h: 6 },
    { x: 1, y: 8, w: 15 - seam, h: lowerBottom - 8 },
    { x: 17 - seam, y: 8, w: seam - 2, h: lowerBottom - 8 },
  ].filter((block) => block.w > 0 && block.h > 0);

  const children: ArtNode[] = [rect({ width: 16, height: 16, fill: palette.ink })];
  for (const block of blocks) {
    children.push(
      group({}, [
        blockShape(block.x, block.y, block.w, block.h, top),
        // Brilho de cima do bloco: a face superior fica um pouco mais clara.
        rect({ x: block.x + 1, y: block.y, width: Math.max(block.w - 2, 1), height: 1, fill: palette.light, opacity: 0.45 }),
      ]),
    );
  }
  if (rim) children.push(rect({ "data-part": "rim", x: 1, y: 0, width: 14, height: 1, fill: palette.light, opacity: kind === "rock" ? 0.6 : 0.9 }));
  if (front) {
    children.push(
      group({ "data-face": "front" }, [
        rect({ x: 0, y: 11, width: 16, height: 5, fill: palette.front }),
        rect({ x: 0, y: 11, width: 16, height: 1, fill: palette.ink }),
        rect({ x: seam, y: 12, width: 1, height: 4, fill: palette.ink }),
        rect({ x: 0, y: 15, width: 16, height: 1, fill: palette.frontShade }),
      ]),
    );
  }
  return group({ "data-part": "stone", "data-tone": tone, "data-ink": palette.ink, "data-top": top }, children);
}

// Bloco com os cantos "comidos" (1 pixel): pedra levemente irregular.
function blockShape(x: number, y: number, w: number, h: number, fill: string): ArtNode {
  if (w < 3 || h < 3) return rect({ x, y, width: w, height: h, fill });
  const d = `M${x + 1} ${y}H${x + w - 1}V${y + 1}H${x + w}V${y + h - 1}H${x + w - 1}V${y + h}H${x + 1}V${y + h - 1}H${x}V${y + 1}H${x + 1}Z`;
  return { tag: "path", attrs: { d, fill } };
}

// Rachadura em zigue-zague, pixel a pixel, do alto até embaixo da pedra.
const CRACK_PIXELS: [number, number, number][] = [
  [7, 1, 2], [8, 3, 1], [6, 4, 2], [7, 6, 1], [9, 7, 2], [10, 9, 1], [8, 10, 2], [7, 12, 2], [4, 5, 2], [3, 6, 1],
];

function cracks(): ArtNode {
  return group(
    { "data-part": "cracks" },
    CRACK_PIXELS.map(([cx, cy, w]) => rect({ x: cx, y: cy, width: w, height: 1, fill: WALL.ink })),
  );
}

// Mastro claro e pano na cor do time, sobre o chão da base.
function flagArt(team: FlagTeam): ArtNode {
  const { cloth, shade } = FLAG_COLOR[team];
  return group({ "data-part": "flag", "data-flag": team }, [
    rect({ x: 4, y: 2, width: 1, height: 12, fill: FLAG_POLE }),
    rect({ x: 5, y: 2, width: 8, height: 6, fill: cloth }),
    rect({ x: 5, y: 6, width: 8, height: 2, fill: shade }),
    rect({ x: 3, y: 14, width: 3, height: 1, fill: FLAG_POLE }),
  ]);
}
