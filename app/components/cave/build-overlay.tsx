import type { CSSProperties } from "react";
import { ItemIcon } from "@/app/components/cave/item-icon";
import { buildHelpText } from "@/app/components/cave/build-wheel";
import { STRUCTURES, type BuildableType } from "@/app/types/structure";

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

// O armazém do time (os materiais dele pagam a construção; sem ele não se constrói) e os materiais do jogador
// (pagam o armazém ao colocá-lo).
type BarProps = { item: BuildableType; warehouse?: { points: number; industrial: number }; points: number };

const BAR_CLASS = "pointer-events-none absolute inset-x-0 bottom-2 z-20 mx-auto flex w-fit flex-col items-center gap-1 border-4 border-[#1c1326] bg-[#1c1326]/85 px-3 py-1.5 text-xs text-violet-100";

// be44: com o modo construção ligado e a roda fechada, só uma etiqueta embaixo com a peça atual, o
// estoque do armazém e a ajuda (a escolha das peças fica na roda, build-wheel.tsx).
export function BuildBar({ item, warehouse, points }: BarProps) {
  if (item === "armazem") return <PlacingBar points={points} />;
  const { name } = STRUCTURES[item];
  return (
    <div data-build-bar className={BAR_CLASS}>
      <p className="flex items-center gap-2 text-sm font-bold text-cave-gold">
        Construindo: {name}
        {warehouse ? (
          <span className="flex items-center gap-1 font-normal text-cyan-200">
            · Armazém <ItemIcon frame="material" className="size-4" />
            {warehouse.points} <ItemIcon frame="industrial" className="size-4" />
            {warehouse.industrial}
          </span>
        ) : (
          <span className="font-normal text-red-300">· Sem armazém</span>
        )}
      </p>
      <p>{buildHelpText(item)}</p>
    </div>
  );
}

// Colocando o armazém comprado na loja: o preço sai dos materiais do jogador ao colocar.
function PlacingBar({ points }: { points: number }) {
  const { cost } = STRUCTURES.armazem;
  return (
    <div data-build-bar="armazem" className={BAR_CLASS}>
      <p className="flex items-center gap-2 text-sm font-bold text-cave-gold">
        Coloque o armazém <ItemIcon frame="material" className="size-4" />
        <span className={points >= cost ? "" : "text-red-400"}>{cost}</span>
      </p>
      <p>Clique numa célula livre da base (menos na frente da porta, nem na bandeira) · Esc: cancelar</p>
    </div>
  );
}
