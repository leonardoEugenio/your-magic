import type { CSSProperties } from "react";

// Quando um bloco de minério industrial quebra: um anel de luz que se abre e faíscas de quatro pontas
// que brotam, sobem girando e somem. Vêm junto dos destroços (wall-debris.tsx); tudo em CSS (globals.css).

// x/y: onde nasce, em % da célula · size: lado, em % da célula · rise: quanto sobe, em células · delay: em ms.
const SPARKLES = [
  { x: 30, y: 40, size: 34, rise: 0.5, delay: 0 },
  { x: 70, y: 35, size: 26, rise: 0.7, delay: 40 },
  { x: 50, y: 62, size: 40, rise: 0.4, delay: 70 },
  { x: 18, y: 66, size: 20, rise: 0.6, delay: 110 },
  { x: 82, y: 64, size: 22, rise: 0.55, delay: 130 },
  { x: 48, y: 22, size: 18, rise: 0.8, delay: 160 },
];

export function OreSparkles() {
  return (
    <>
      <span data-part="ore-ring" className="ore-ring absolute left-1/2 top-1/2 h-full w-full rounded-full border-2 border-[#9af0ff]" />
      {SPARKLES.map((spark) => (
        <span
          key={`${spark.x}${spark.y}`}
          data-part="ore-sparkle"
          className="ore-sparkle absolute bg-white"
          style={
            {
              left: `${spark.x}%`,
              top: `${spark.y}%`,
              width: `${spark.size}%`,
              height: `${spark.size}%`,
              animationDelay: `${spark.delay}ms`,
              "--spark-rise": spark.rise,
            } as CSSProperties
          }
        />
      ))}
    </>
  );
}
