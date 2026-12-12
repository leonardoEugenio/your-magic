import type { CSSProperties } from "react";
import { BuildCard } from "@/app/components/cave/build-card";
import type { Team } from "@/app/types/room";
import type { BuildableType } from "@/app/types/structure";

const cells = (n: number) => `calc(var(--cell) * ${n})`;

// Prévia da peça na célula apontada: verde se dá para construir, vermelha se não.
export function BuildGhost({ x, y, valid }: { x: number; y: number; valid: boolean }) {
  const style: CSSProperties = { left: cells(x), top: cells(y), width: "var(--cell)", height: "var(--cell)" };
  return (
    <div
      data-build-ghost={valid ? "ok" : "blocked"}
      className={`absolute border-2 ${valid ? "border-emerald-300 bg-emerald-400/35" : "border-red-400 bg-red-500/35"}`}
      style={style}
    />
  );
}

// Área de construção do time: um quadrado em volta da bandeira, com a borda reta
// exatamente na linha das células (a bandeira ocupa a célula do meio).
export function BaseRing({ x, y, radius }: { x: number; y: number; radius: number }) {
  const style: CSSProperties = {
    left: cells(x - radius),
    top: cells(y - radius),
    width: cells(2 * radius + 1),
    height: cells(2 * radius + 1),
  };
  return <div data-base-ring className="absolute box-border border-4 border-amber-300/70" style={style} />;
}

// Prévia de uma peça de várias células (a torre tem duas): todas verdes ou todas vermelhas.
export function BuildGhosts({ cells: placed, valid }: { cells: { x: number; y: number }[]; valid: boolean }) {
  return (
    <>
      {placed.map(({ x, y }) => (
        <BuildGhost key={`${x},${y}`} x={x} y={y} valid={valid} />
      ))}
    </>
  );
}

// O armazém do time (os materiais dele pagam a construção; sem ele não se constrói).
type BarProps = { item: BuildableType; team: Team; warehouse?: { points: number; industrial: number } };

// be44: com o modo construção ligado e a roda fechada, o card da peça escolhida (build-card.tsx).
export function BuildBar({ item, team, warehouse }: BarProps) {
  return <BuildCard type={item} team={team} warehouse={warehouse} />;
}
