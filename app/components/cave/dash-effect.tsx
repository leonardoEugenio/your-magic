import type { CSSProperties } from "react";
import sheet from "@/public/sprites/efeitos/raio-dash.json";

// Dash (be22): um raio mágico e imponente do ponto onde o dash começou até o
// boneco, em pixel art (folha efeitos/raio-dash, skill pixel-art). O raio é
// montado em pedaços de 1 célula que ondulam um atrás do outro (a onda corre
// pelo raio): o primeiro é a ponta afilada que nasce do boneco, o último a
// ponta espelhada, e cada pedaço tem o corpo semitransparente com um relâmpago
// em zigue-zague por cima. Em volta do boneco, um semicírculo de energia que
// liga com a cauda e some junto com ela. Faíscas espalhadas e um estouro no
// começo do dash.
// Fica dentro da caixa do boneco e aponta para trás (`angle` + 180°).
export const RAIO_MS = 300;

const SHEET_URL = "/sprites/efeitos/raio-dash.png";
const { w: SHEET_W, h: SHEET_H } = sheet.meta.size;
// Distância entre um quadro e o próximo na folha (a mesma em todas as linhas).
const FRAME_STEP = sheet.frames["raio-1"].frame.x - sheet.frames["raio-0"].frame.x;
const BEAM_CELLS_HIGH = 1;
const SPARK_CELLS = 0.6;
const TAIL_BURST_CELLS = 1.2;
// Semicírculo em volta do boneco: 2,6 células, com o boneco no meio.
const SHIELD_CELLS = 2.6;
// Atraso da onda entre um pedaço e o seguinte.
const WAVE_STEP_MS = 40;

type Piece = keyof typeof sheet.animations;

const cells = (n: number) => `calc(var(--cell) * ${n})`;

// Fundo de uma peça da folha num retângulo de `width` × `height` células,
// animado pelos quadros dela (keyframes `dash-frames` em globals.css).
function art(piece: Piece, width: number, height: number): CSSProperties {
  const first = sheet.frames[`${piece}-0` as keyof typeof sheet.frames].frame;
  const pxX = width / first.w;
  const pxY = height / first.h;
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

// Um pedaço do raio (e um relâmpago) por célula do caminho (pelo menos 1).
export const arcCount = (length: number) => Math.max(1, Math.ceil(length));

// Corpo do pedaço `index` de `count`: a ponta no boneco (0), a ponta espelhada
// no fim e o corpo no meio. Com um pedaço só, ele é a ponta do boneco.
function pieceOf(index: number, count: number): { piece: Piece; mirrored: boolean } {
  if (index === 0) return { piece: "ponta", mirrored: false };
  if (index === count - 1) return { piece: "ponta", mirrored: true };
  return { piece: "raio", mirrored: false };
}

export function DashEffect({ angle, length }: { angle: number; length: number }) {
  const beamLength = Math.max(1, length);
  // Um pedaço por célula: o último fica com o que sobra do comprimento.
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
      {Array.from({ length: arcs }, (_, i) => {
        const width = Math.min(1, beamLength - i);
        const { piece, mirrored } = pieceOf(i, arcs);
        return (
          <span
            key={`pedaco-${i}`}
            data-part="dash-segment"
            data-piece={mirrored ? "ponta-fim" : piece}
            className="dash-onda absolute top-0"
            style={{ left: cells(i), width: cells(width), height: cells(BEAM_CELLS_HIGH), animationDelay: `${-i * WAVE_STEP_MS}ms` }}
          >
            <span
              data-part="dash-raio-beam"
              className="dash-raio absolute inset-0"
              style={{ ...art(piece, width, BEAM_CELLS_HIGH), transform: mirrored ? "scaleX(-1)" : undefined }}
            />
            {/* Cada pedaço começa num quadro diferente do relâmpago: o zigue-zague não se repete. */}
            <span data-part="dash-arc" className="dash-arco absolute inset-0" style={{ ...art("arco", width, BEAM_CELLS_HIGH), animationDelay: `${-(i % 4) * 37}ms, 0ms` }} />
          </span>
        );
      })}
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
      <span
        data-part="dash-semicircle"
        className="dash-escudo absolute"
        style={{
          ...art("escudo", SHIELD_CELLS, SHIELD_CELLS),
          left: cells(-SHIELD_CELLS / 2),
          top: `calc(50% - ${cells(SHIELD_CELLS / 2)})`,
          width: cells(SHIELD_CELLS),
          height: cells(SHIELD_CELLS),
        }}
      />
      <Burst part="dash-burst-tail" left="100%" size={TAIL_BURST_CELLS} />
    </span>
  );
}

// Estouro centrado num ponto do raio (no começo do dash).
function Burst({ part, left, size }: { part: string; left: string; size: number }) {
  return (
    <span
      data-part={part}
      className="dash-estouro absolute top-1/2"
      style={{ ...art("estouro", size, size), left, width: cells(size), height: cells(size) }}
    />
  );
}
