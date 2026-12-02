"use client";

import type { ReactNode } from "react";
import { useTilePattern } from "@/app/hooks/use-tile-pattern";
import { SHEETS } from "@/app/lib/sprites";

// Cada ladrilho de 16 px do mapa aparece com 3 px de tela por pixel da arte.
const TILE_SIZE = 48;
const tileStyle = (url: string | undefined) =>
  url ? { backgroundImage: `url(${url})`, backgroundSize: `${TILE_SIZE}px`, imageRendering: "pixelated" as const } : {};

// Moldura da loja (e do inventário) no estilo do mapa: parede de pedra em volta e chão da caverna dentro.
// `wide`: a loja, que tem menu, itens e detalhes lado a lado.
export function ShopFrame({ children, label = "Loja", wide = false }: { children: ReactNode; label?: string; wide?: boolean }) {
  const wall = useTilePattern(SHEETS.tiles, [["parede-frente"]]);
  const floor = useTilePattern(SHEETS.tiles, [["chao-0", "chao-1"], ["chao-2", "chao-3"]]);
  return (
    <section
      role="dialog"
      aria-label={label}
      className={`w-full ${wide ? "max-w-6xl" : "max-w-4xl"} p-3 shadow-[0_0_28px_rgba(168,85,247,0.5)] sm:p-4`}
      style={{ backgroundColor: "#4a3563", ...tileStyle(wall) }}
    >
      <div className="flex flex-col gap-3 bg-cave-floor p-3 text-violet-100 sm:p-4" style={{ ...tileStyle(floor), boxShadow: "inset 0 0 0 4px #1c1326" }}>
        {children}
      </div>
    </section>
  );
}
