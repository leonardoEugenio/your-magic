import type { CSSProperties } from "react";
import sheet from "@/public/sprites/efeitos/raio-dash.json";

// Dash (be22): um raio reto, mágico e imponente do ponto onde o dash começou até
// o boneco, em pixel art (folha efeitos/raio-dash, skill pixel-art). Camadas:
// o corpo do raio (esticado), um relâmpago em zigue-zague por célula do caminho,
// faíscas espalhadas e um estouro em cada ponta. Fica dentro da caixa do boneco
// e aponta para trás (`angle` + 180°).
export const RAIO_MS = 300;

const SHEET_URL = "/sprites/efeitos/raio-dash.png";
const TILE = 16;
const { w: SHEET_W, h: SHEET_H } = sheet.meta.size;
// Distância entre um quadro e o próximo na folha (a mesma em todas as linhas).
const FRAME_STEP = sheet.frames["raio-1"].frame.x - sheet.frames["raio-0"].frame.x;
const BEAM_CELLS_HIGH = 1;
const SPARK_CELLS = 0.6;
const HEAD_BURST_CELLS = 1.3;
const TAIL_BURST_CELLS = 1.2;

type Piece = keyof typeof sheet.animations;

const cells = (n: number) => `calc(var(--cell) * ${n})`;

// Fundo de uma peça da folha num retângulo de `width` × `height` células,
// animado pelos quadros dela (keyframes `dash-frames` em globals.css).
function art(piece: Piece, width: number, height: number): CSSProperties {
  const first = sheet.frames[`${piece}-0` as keyof typeof sheet.frames].frame;
  const pxX = width / TILE;
  const pxY = height / TILE;
  return {
    backgroundImage: `url(${SHEET_URL})`,
    backgroundSize: `${cells(SHEET_W * pxX)} ${cells(SHEET_H * pxY)}`,
    "--frame-to": cells(-FRAME_STEP * sheet.animations[piece].length * pxX),
    "--frame-y": cells(-first.y * pxY),
  } as CSSProperties;
}

// Quantas faíscas: pelo menos 8, umas 4 por célula de raio.
export function sparkCount(length: number): number {
  return Math.max(8, Math.round(length * 4));
}

// Um relâmpago por célula do caminho (pelo menos 1).
export const arcCount = (length: number) => Math.max(1, Math.ceil(length));

export function DashEffect({ angle, length }: { angle: number; length: number }) {
  const beamLength = Math.max(1, length);
  const container = {
    width: cells(beamLength),
    height: cells(BEAM_CELLS_HIGH),
    transform: `translateY(-50%) rotate(${angle + 180}deg)`,
    transformOrigin: "0 50%",
  } as CSSProperties;
  const sparks = sparkCount(beamLength);
  const arcs = arcCount(beamLength);

  return (
    <span data-part="dash-raio" data-length={beamLength} aria-hidden="true" className="pointer-events-none absolute left-1/2 top-1/2" style={container}>
      <span data-part="dash-raio-beam" className="dash-raio absolute inset-0" style={art("raio", beamLength, BEAM_CELLS_HIGH)} />
      {Array.from({ length: arcs }, (_, i) => (
        <span
          key={`arco-${i}`}
          data-part="dash-arc"
          className="dash-arco absolute top-0"
          // Cada célula começa num quadro diferente do relâmpago: o zigue-zague não se repete.
          style={{ ...art("arco", 1, BEAM_CELLS_HIGH), left: cells(i), width: cells(1), height: cells(BEAM_CELLS_HIGH), animationDelay: `${-(i % 4) * 37}ms, 0ms` }}
        />
      ))}
      {Array.from({ length: sparks }, (_, i) => (
        <span
          key={`faisca-${i}`}
          data-part="dash-particle"
          className="dash-faisca absolute"
          style={{
            ...art("faisca", SPARK_CELLS, SPARK_CELLS),
            left: `${((i + 0.5) / sparks) * 100}%`,
            top: `calc(50% + ${cells(((i % 5) - 2) * 0.22)})`,
            width: cells(SPARK_CELLS),
            height: cells(SPARK_CELLS),
            animationDelay: `${(i % 4) * 20}ms`,
          }}
        />
      ))}
      <Burst part="dash-burst-head" left="0%" size={HEAD_BURST_CELLS} />
      <Burst part="dash-burst-tail" left="100%" size={TAIL_BURST_CELLS} />
    </span>
  );
}

// Estouro centrado num ponto do raio: na ponta (o boneco) e no começo do dash.
function Burst({ part, left, size }: { part: string; left: string; size: number }) {
  return (
    <span
      data-part={part}
      className="dash-estouro absolute top-1/2"
      style={{ ...art("estouro", size, size), left, width: cells(size), height: cells(size) }}
    />
  );
}
