import { blockSeam, cellHash, pebblesAt, wallTone, type Pebble } from "@/app/lib/cave-art";

// Desenho de uma célula da caverna em pixel art (tile de 16 × 16 unidades).
// `x`/`y` são a posição ABSOLUTA no mapa: a arte de cada célula é sempre a mesma.

export type TileKind = "floor" | "wall" | "rock";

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

const FLOOR = "#3b2a4f";
const FLOOR_LIGHT = "#46335d";
const FLOOR_DARK = "#322342";
const FLOOR_SHADOW = "#22172d";
const PEBBLE = { body: "#654d84", light: "#8a6fae", shadow: "#1c1326" };

type CaveTileProps = {
  kind: TileKind;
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
  // Chão da base: bandeira desenhada por cima, na cor do time (be14).
  flag?: "vermelho" | "azul";
};

const FLAG_COLOR = { vermelho: { cloth: "#e0453a", shade: "#a02a24" }, azul: { cloth: "#3a8fe0", shade: "#256aa8" } };
const FLAG_POLE = "#d9cfe6";

export function CaveTile({ kind, x, y, front = false, rim = false, shadow = false, cracked = false, flag }: CaveTileProps) {
  return (
    <svg
      data-tile={kind}
      viewBox="0 0 16 16"
      preserveAspectRatio="none"
      shapeRendering="crispEdges"
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 h-full w-full"
    >
      {kind === "floor" ? (
        <Floor x={x} y={y} shadow={shadow} />
      ) : (
        <Stone x={x} y={y} front={front} rim={rim} palette={kind === "rock" ? ROCK : WALL} kind={kind} />
      )}
      {cracked && kind === "wall" && <Cracks />}
      {flag && kind === "floor" && <Flag team={flag} />}
    </svg>
  );
}

function Floor({ x, y, shadow }: { x: number; y: number; shadow: boolean }) {
  // Textura discreta: quatro pontinhos claros/escuros sempre no mesmo lugar.
  const specks = [0, 1, 2, 3].map((i) => {
    const h = cellHash(x, y, 20 + i);
    return { x: h % 16, y: (h >>> 4) % 16, fill: i % 2 === 0 ? FLOOR_LIGHT : FLOOR_DARK };
  });
  return (
    <g data-part="floor">
      <rect width={16} height={16} fill={FLOOR} />
      {specks.map((speck, i) => (
        <rect key={i} x={speck.x} y={speck.y} width={1} height={1} fill={speck.fill} />
      ))}
      {shadow && <rect data-part="wall-shadow" width={16} height={2} fill={FLOOR_SHADOW} opacity={0.8} />}
      {pebblesAt(x, y).map((pebble, i) => (
        <PebbleShape key={i} pebble={pebble} />
      ))}
    </g>
  );
}

const PEBBLE_SIZE: Record<Pebble["size"], [number, number]> = { 1: [2, 1], 2: [3, 2], 3: [4, 3] };

function PebbleShape({ pebble }: { pebble: Pebble }) {
  const [width, height] = PEBBLE_SIZE[pebble.size];
  return (
    <g data-decor={pebble.kind} data-size={pebble.size}>
      <rect x={pebble.x} y={pebble.y + 1} width={width} height={height} fill={PEBBLE.shadow} opacity={0.7} />
      <rect x={pebble.x} y={pebble.y} width={width} height={height} fill={PEBBLE.body} />
      <rect x={pebble.x} y={pebble.y} width={1} height={1} fill={PEBBLE.light} />
    </g>
  );
}

type StoneProps = { x: number; y: number; front: boolean; rim: boolean; palette: StonePalette; kind: TileKind };

// Dois andares de blocos de pedra com juntas desencontradas, contorno escuro e
// face de cima mais clara; com chão abaixo, a face da frente fica à mostra.
function Stone({ x, y, front, rim, palette, kind }: StoneProps) {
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

  return (
    <g data-part="stone" data-tone={tone} data-ink={palette.ink} data-top={top}>
      <rect width={16} height={16} fill={palette.ink} />
      {blocks.map((block, i) => (
        <g key={i}>
          <BlockShape {...block} fill={top} />
          {/* Brilho de cima do bloco: a face superior fica um pouco mais clara. */}
          <rect x={block.x + 1} y={block.y} width={Math.max(block.w - 2, 1)} height={1} fill={palette.light} opacity={0.45} />
        </g>
      ))}
      {rim && <rect data-part="rim" x={1} y={0} width={14} height={1} fill={palette.light} opacity={kind === "rock" ? 0.6 : 0.9} />}
      {front && (
        <g data-face="front">
          <rect x={0} y={11} width={16} height={5} fill={palette.front} />
          <rect x={0} y={11} width={16} height={1} fill={palette.ink} />
          <rect x={seam} y={12} width={1} height={4} fill={palette.ink} />
          <rect x={0} y={15} width={16} height={1} fill={palette.frontShade} />
        </g>
      )}
    </g>
  );
}

// Bandeira em pixel art: mastro claro e pano da cor do time.
function Flag({ team }: { team: "vermelho" | "azul" }) {
  const { cloth, shade } = FLAG_COLOR[team];
  return (
    <g data-part="flag" data-flag={team}>
      <rect x={4} y={2} width={1} height={12} fill={FLAG_POLE} />
      <rect x={5} y={2} width={8} height={6} fill={cloth} />
      <rect x={5} y={6} width={8} height={2} fill={shade} />
      <rect x={3} y={14} width={3} height={1} fill={FLAG_POLE} />
    </g>
  );
}

// Rachadura em zigue-zague, pixel a pixel, do alto até embaixo da pedra.
const CRACK_PIXELS: [number, number, number][] = [
  [7, 1, 2], [8, 3, 1], [6, 4, 2], [7, 6, 1], [9, 7, 2], [10, 9, 1], [8, 10, 2], [7, 12, 2], [4, 5, 2], [3, 6, 1],
];

function Cracks() {
  return (
    <g data-part="cracks">
      {CRACK_PIXELS.map(([cx, cy, w], i) => (
        <rect key={i} x={cx} y={cy} width={w} height={1} fill={WALL.ink} />
      ))}
    </g>
  );
}

// Bloco com os cantos "comidos" (1 pixel): pedra levemente irregular.
function BlockShape({ x, y, w, h, fill }: { x: number; y: number; w: number; h: number; fill: string }) {
  if (w < 3 || h < 3) return <rect x={x} y={y} width={w} height={h} fill={fill} />;
  const d = `M${x + 1} ${y}H${x + w - 1}V${y + 1}H${x + w}V${y + h - 1}H${x + w - 1}V${y + h}H${x + 1}V${y + h - 1}H${x}V${y + 1}H${x + 1}Z`;
  return <path d={d} fill={fill} />;
}
