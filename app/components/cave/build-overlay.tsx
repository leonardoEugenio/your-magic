import type { CSSProperties } from "react";
import { ItemIcon } from "@/app/components/cave/item-icon";
import { BUILDABLE_TYPES, STRUCTURES, type BuildableType } from "@/app/types/structure";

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

// `points` e `industrial` são os materiais do baú da base: são eles que pagam a construção.
type BarProps = { item: BuildableType; points: number; industrial?: number; onPick: (item: BuildableType) => void };

// Ícone da peça no menu (be39: a torreta tem o dela; as outras, só o nome).
const ICONS: Partial<Record<BuildableType, string>> = { torreta: "torreta" };

// Barra do modo construção, embaixo da caverna.
export function BuildBar({ item, points, industrial = 0, onPick }: BarProps) {
  return (
    <div
      data-build-bar
      className="absolute inset-x-0 bottom-2 z-20 mx-auto flex w-fit flex-col items-center gap-1 rounded bg-black/70 px-3 py-2 text-xs text-violet-100"
    >
      <div className="flex gap-2">
        {BUILDABLE_TYPES.map((type, index) => {
          const { name, cost, industrialCost = 0 } = STRUCTURES[type];
          const icon = ICONS[type];
          return (
            <button
              key={type}
              type="button"
              aria-pressed={item === type}
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => onPick(type)}
              className={`flex items-center gap-1 rounded border-2 px-2 py-1 ${item === type ? "border-amber-300 bg-cave-panel" : "border-cave-stone bg-cave-panel/60"}`}
            >
              {icon && <ItemIcon frame={icon} className="size-5" />}
              {index + 1}. {name}
              <span className={`flex items-center gap-0.5 ${points >= cost ? "text-cave-gold" : "text-red-400"}`}><ItemIcon frame="material" className="size-4" />{cost}</span>
              {industrialCost > 0 && <span className={`flex items-center gap-0.5 ${industrial >= industrialCost ? "text-cave-gold" : "text-red-400"}`}><ItemIcon frame="industrial" className="size-4" />{industrialCost}</span>}
            </button>
          );
        })}
      </div>
      <p className="flex items-center gap-2 text-cyan-200">Baú da base: <ItemIcon frame="material" className="size-4" />{points} <ItemIcon frame="industrial" className="size-4" />{industrial}</p>
      <p>Clique: construir · Botão direito: desmontar (devolve metade ao baú) · R: girar a torre (ela fica no lugar de um muro) · C ou Esc: sair</p>
    </div>
  );
}
