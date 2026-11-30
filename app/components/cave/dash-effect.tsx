import type { CSSProperties } from "react";
import sheet from "@/public/sprites/efeitos/raio-dash.json";

// Dash (be22): um raio reto, mágico e imponente do ponto onde o dash começou
// até o boneco, em pixel art (folha efeitos/raio-dash, skill pixel-art): o
// corpo do raio, liso e opaco, em ladrilhos quadrados lado a lado no caminho todo,
// com um relâmpago em zigue-zague por ladrilho por cima. Em volta do boneco, um semicírculo de energia que
// liga com a cauda e some junto com ela. Faíscas espalhadas e um estouro no
// começo do dash.
// Fica dentro da caixa do boneco e aponta para trás (`angle` + 180°).
export const RAIO_MS = 300;

const SHEET_URL = "/sprites/efeitos/raio-dash.png";
const { w: SHEET_W, h: SHEET_H } = sheet.meta.size;
// Distância entre um quadro e o próximo na folha (a mesma em todas as linhas).
const FRAME_STEP = sheet.frames["raio-1"].frame.x - sheet.frames["raio-0"].frame.x;
// Escala única da folha: cada pixel da arte mede TILE_CELLS / 16 de célula, na largura e na
// altura. Esticar um quadro só num eixo borrava a textura (pixels achatados).
// O quadro de 16 px vira um ladrilho quadrado; a cauda é uma fila deles, e o semicírculo
// (32 px) mede o dobro, com as pontas nas bordas da cauda.
const TILE_CELLS = 1.25;
const SPARK_CELLS = 0.6;
const TAIL_BURST_CELLS = 1.2;
// Semicírculo em volta do boneco, com o boneco no meio.
const SHIELD_CELLS = TILE_CELLS * 2;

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

// Quantos ladrilhos cabem na cauda (pelo menos 1); o último é cortado na ponta.
export const arcCount = (length: number) => Math.max(1, Math.ceil(length / TILE_CELLS));

export function DashEffect({ angle, length }: { angle: number; length: number }) {
  const beamLength = Math.max(1, length);
  const container = {
    width: cells(beamLength),
    height: cells(TILE_CELLS),
    transform: `translateY(-50%) rotate(${angle + 180}deg)`,
    transformOrigin: "0 50%",
  } as CSSProperties;
  const sparks = sparkCount(beamLength);
  const arcs = arcCount(beamLength);

  return (
    <span data-part="dash-raio" data-length={beamLength} aria-hidden="true" className="pointer-events-none absolute left-1/2 top-1/2" style={container}>
      <span className="absolute inset-0 overflow-hidden">
        {Array.from({ length: arcs }, (_, i) => (
          <span
            key={`raio-${i}`}
            data-part="dash-raio-beam"
            className="dash-raio absolute top-0"
            style={{ ...art("raio", TILE_CELLS, TILE_CELLS), left: cells(i * TILE_CELLS), width: cells(TILE_CELLS), height: cells(TILE_CELLS) }}
          />
        ))}
        {Array.from({ length: arcs }, (_, i) => (
          <span
            key={`arco-${i}`}
            data-part="dash-arc"
            className="dash-arco absolute top-0"
            // Cada ladrilho começa num quadro diferente do relâmpago: o zigue-zague não se repete.
            style={{
              ...art("arco", TILE_CELLS, TILE_CELLS),
              left: cells(i * TILE_CELLS),
              width: cells(TILE_CELLS),
              height: cells(TILE_CELLS),
              animationDelay: `${-(i % 4) * 37}ms, 0ms`,
            }}
          />
        ))}
      </span>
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
