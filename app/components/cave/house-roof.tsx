import type { CSSProperties } from "react";
import type { House, PlayerView } from "@/app/types/cave";

const cells = (n: number) => `calc(var(--cell) * ${n})`;

// Chave de arte do telhado da fase B. Hoje são telhas genéricas na cor do
// time, e depois a chave ganha a sua textura.
export const ROOF_ART = "structure/telhado";

const TILE: Record<House["team"], [string, string]> = { vermelho: ["#8e3b2f", "#a5483a"], azul: ["#2f4f8e", "#3a5fa5"] };

const inRoom = (house: House, x: number, y: number) =>
  x > house.x && y > house.y && x < house.x + house.size - 1 && y < house.y + house.size - 1;

// Telhados das casas: escondem o cômodo de quem está fora; somem para quem
// está dentro (no chão); para quem subiu, são o chão onde ele anda.
export function HouseRoofs({ view }: { view: PlayerView }) {
  const me = view.selfAt && { x: Math.round(view.selfAt.x), y: Math.round(view.selfAt.y) };
  const onRoof = view.selfFloor === 1;
  const seen = (house: House) =>
    house.team === view.team ||
    view.rows.some((row, y) => [...row].some((char, x) => char !== " " && inHouseRect(house, view.origin.x + x, view.origin.y + y)));
  return (
    <>
      {(view.houses ?? []).filter(seen).map((house) => {
        if (!onRoof && me && inRoom(house, me.x, me.y)) return null;
        return <Roof key={house.team} house={house} walkable={onRoof} />;
      })}
    </>
  );
}

function inHouseRect(house: House, x: number, y: number) {
  return x >= house.x && y >= house.y && x < house.x + house.size && y < house.y + house.size;
}

function Roof({ house, walkable }: { house: House; walkable: boolean }) {
  const [dark, light] = TILE[house.team];
  // De fora, o telhado cobre só o cômodo: a moldura de paredes e a porta ficam
  // à mostra (dá para achar a entrada). Quem sobe anda por toda a casa.
  const inset = walkable ? 0 : 1;
  const style: CSSProperties = {
    left: cells(house.x + inset),
    top: cells(house.y + inset),
    width: cells(house.size - 2 * inset),
    height: cells(house.size - 2 * inset),
    backgroundImage: `repeating-linear-gradient(0deg, ${dark} 0 calc(var(--cell) * 0.45), ${light} calc(var(--cell) * 0.45) calc(var(--cell) * 0.5))`,
  };
  const hatch: CSSProperties = {
    left: cells(house.stairs.x - house.x - inset),
    top: cells(house.stairs.y - house.y - inset),
    width: "var(--cell)",
    height: "var(--cell)",
  };
  return (
    <div data-roof={house.team} data-art={ROOF_ART} className={`absolute border-2 border-black/70 ${walkable ? "" : "shadow-[0_5px_10px_rgba(0,0,0,0.75)]"}`} style={style}>
      {walkable && <div data-roof-hatch className="absolute border-2 border-dashed border-amber-200 bg-black/50" style={hatch} />}
    </div>
  );
}
