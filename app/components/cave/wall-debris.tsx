import type { CSSProperties } from "react";
import { OreSparkles } from "@/app/components/cave/ore-sparkles";
import type { CellChar } from "@/app/types/cave";

// Destroços do bloco que acabou de quebrar (be21): um clarão, uma nuvem de
// poeira e pedaços de tamanhos diferentes, na cor do material, que voam para
// fora, giram e caem. Tudo em CSS (globals.css), ~450 ms.

export type DebrisMaterial = "wall" | "dark" | "ore";

// Três tons por material: claro, meio e sombra (cores da tile-art).
export const DEBRIS_COLORS: Record<DebrisMaterial, [string, string, string]> = {
  wall: ["#ab8fce", "#7a5c9c", "#4a3563"],
  dark: ["#2f3d4f", "#1b2430", "#121923"],
  ore: ["#e6fdff", "#62e4ff", "#2f9cf0"],
};

export function debrisMaterial(char: CellChar): DebrisMaterial {
  if (char === "D" || char === "m") return "dark";
  if (char === "i") return "ore";
  return "wall";
}

// x/y: para onde o pedaço vai, em células · size: lado, em fração da célula ·
// spin: quanto gira · tone: qual dos três tons · delay: em ms.
const PIECES = [
  { x: -0.7, y: -0.6, size: 0.3, spin: 160, tone: 0, delay: 0 },
  { x: 0.65, y: -0.7, size: 0.26, spin: -140, tone: 1, delay: 10 },
  { x: -0.75, y: 0.35, size: 0.22, spin: 200, tone: 2, delay: 20 },
  { x: 0.75, y: 0.4, size: 0.3, spin: -190, tone: 1, delay: 0 },
  { x: 0.05, y: -0.9, size: 0.2, spin: 120, tone: 0, delay: 30 },
  { x: -0.1, y: 0.85, size: 0.24, spin: -110, tone: 2, delay: 15 },
  { x: -0.95, y: -0.1, size: 0.16, spin: 260, tone: 1, delay: 40 },
  { x: 0.95, y: -0.15, size: 0.18, spin: -240, tone: 0, delay: 25 },
  { x: 0.4, y: 0.9, size: 0.14, spin: 300, tone: 0, delay: 50 },
  { x: -0.45, y: -0.95, size: 0.12, spin: -280, tone: 2, delay: 35 },
];

// Minério: os pedaços de tom 2 são lascas da pedra em volta; os outros são estilhaços de cristal
// (losangos compridos, mais claros que a pedra), maiores que os pedaços de parede.
const ORE_STONE = "#33243f";
const SHARD = "polygon(50% 0, 100% 50%, 50% 100%, 0 50%)";

export function WallDebris({ char = "#" }: { char?: CellChar }) {
  const material = debrisMaterial(char);
  const colors = DEBRIS_COLORS[material];
  const isOre = material === "ore";
  return (
    <span className="pointer-events-none absolute inset-0" data-debris-material={material}>
      <span data-part="debris-flash" className="debris-flash absolute inset-0" style={{ background: colors[0] }} />
      <span
        data-part="debris-dust"
        className="debris-dust absolute left-1/2 top-1/2 h-full w-full rounded-full"
        style={{
          background: `radial-gradient(circle, ${colors[1]}cc 0%, ${colors[2]}66 45%, transparent 70%)`,
        }}
      />
      {isOre && <OreSparkles />}
      {PIECES.map((piece) => {
        const stone = isOre && piece.tone === 2;
        const shard = isOre && !stone;
        return (
          <span
            key={`${piece.x}${piece.y}`}
            data-part="debris"
            className="wall-debris absolute left-1/2 top-1/2"
            style={
              {
                width: `${piece.size * (shard ? 70 : 100)}%`,
                height: `${piece.size * (shard ? 150 : 100)}%`,
                background: stone ? ORE_STONE : colors[piece.tone],
                clipPath: shard ? SHARD : undefined,
                boxShadow: shard ? undefined : `inset -1px -1px 0 ${colors[2]}`,
                animationDelay: `${piece.delay}ms`,
                "--debris-x": piece.x,
                "--debris-y": piece.y,
                "--debris-spin": `${piece.spin}deg`,
              } as CSSProperties
            }
          />
        );
      })}
    </span>
  );
}
