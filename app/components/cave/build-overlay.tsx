import type { CSSProperties } from "react";
import { STRUCTURE_TYPES, STRUCTURES, type StructureType } from "@/app/types/structure";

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

// Área de construção do time: um círculo em volta da bandeira.
export function BaseRing({ x, y, radius }: { x: number; y: number; radius: number }) {
  const style: CSSProperties = {
    left: cells(x + 0.5 - radius),
    top: cells(y + 0.5 - radius),
    width: cells(2 * radius),
    height: cells(2 * radius),
  };
  return <div data-base-ring className="absolute rounded-full border-2 border-dashed border-amber-300/60" style={style} />;
}

type BarProps = { item: StructureType; points: number; onPick: (item: StructureType) => void };

// Barra do modo construção, embaixo da caverna.
export function BuildBar({ item, points, onPick }: BarProps) {
  return (
    <div
      data-build-bar
      className="absolute inset-x-0 bottom-2 z-20 mx-auto flex w-fit flex-col items-center gap-1 rounded bg-black/70 px-3 py-2 text-xs text-violet-100"
    >
      <div className="flex gap-2">
        {STRUCTURE_TYPES.map((type, index) => {
          const { name, cost } = STRUCTURES[type];
          return (
            <button
              key={type}
              type="button"
              aria-pressed={item === type}
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => onPick(type)}
              className={`rounded border-2 px-2 py-1 ${item === type ? "border-amber-300 bg-cave-panel" : "border-cave-stone bg-cave-panel/60"}`}
            >
              {index + 1}. {name} <span className={points >= cost ? "text-cave-gold" : "text-red-400"}>({cost})</span>
            </button>
          );
        })}
      </div>
      <p>Clique: construir · Botão direito: desmontar (devolve metade) · C ou Esc: sair</p>
    </div>
  );
}
