import type { CSSProperties } from "react";
import sheet from "@/public/sprites/efeitos/raio-dash.json";

// Dash (be22): um raio reto e mágico do ponto onde o dash começou até o boneco,
// com faíscas em pixel art (folha efeitos/raio-dash, skill pixel-art) espalhadas
// ao longo dele. Fica dentro da caixa do boneco e aponta para trás (`angle` + 180°).
export const RAIO_MS = 300;

const SHEET_URL = "/sprites/efeitos/raio-dash.png";
const BEAM_CELLS_HIGH = 0.6;
const SPARK_CELLS = 0.4;
const { w: SHEET_W, h: SHEET_H } = sheet.meta.size;
const BEAM = sheet.frames["raio-0"].frame;
const SPARK = sheet.frames["faisca-0"].frame;
// Distância entre um quadro e o próximo na folha (mesma para o raio e as faíscas).
const FRAME_STEP = sheet.frames["raio-1"].frame.x - BEAM.x;

const cells = (n: number) => `calc(var(--cell) * ${n})`;

// Quantas faíscas: pelo menos 6, umas 3 por célula de raio.
export function sparkCount(length: number): number {
  return Math.max(6, Math.round(length * 3));
}

export function DashEffect({ angle, length }: { angle: number; length: number }) {
  const beamLength = Math.max(1, length);
  // 1 pixel da folha na horizontal (o raio estica) e na vertical.
  const pxX = beamLength / BEAM.w;
  const pxY = BEAM_CELLS_HIGH / BEAM.h;
  const beam = {
    width: cells(beamLength),
    height: cells(BEAM_CELLS_HIGH),
    transform: `translateY(-50%) rotate(${angle + 180}deg)`,
    transformOrigin: "0 50%",
  } as CSSProperties;
  const beamArt = {
    backgroundImage: `url(${SHEET_URL})`,
    backgroundSize: `${cells(SHEET_W * pxX)} ${cells(SHEET_H * pxY)}`,
    "--frame-to": cells(-FRAME_STEP * sheet.animations.raio.length * pxX),
    "--frame-y": cells(-BEAM.y * pxY),
  } as CSSProperties;

  const sparkPx = SPARK_CELLS / SPARK.w;
  const count = sparkCount(beamLength);
  return (
    <span data-part="dash-raio" data-length={beamLength} aria-hidden="true" className="pointer-events-none absolute left-1/2 top-1/2" style={beam}>
      <span data-part="dash-raio-beam" className="dash-raio absolute inset-0" style={beamArt} />
      {Array.from({ length: count }, (_, i) => (
        <span
          key={i}
          data-part="dash-particle"
          className="dash-faisca absolute"
          style={
            {
              left: `${((i + 0.5) / count) * 100}%`,
              top: `calc(50% + ${cells(((i % 3) - 1) * 0.25)})`,
              width: cells(SPARK_CELLS),
              height: cells(SPARK_CELLS),
              animationDelay: `${(i % 4) * 20}ms`,
              backgroundImage: `url(${SHEET_URL})`,
              backgroundSize: `${cells(SHEET_W * sparkPx)} ${cells(SHEET_H * sparkPx)}`,
              "--frame-to": cells(-FRAME_STEP * sheet.animations.faisca.length * sparkPx),
              "--frame-y": cells(-SPARK.y * sparkPx),
            } as CSSProperties
          }
        />
      ))}
    </span>
  );
}
