"use client";

import type { ReactNode } from "react";
import { ItemIcon } from "@/app/components/cave/item-icon";
import { useTilePattern } from "@/app/hooks/use-tile-pattern";
import { SHEETS } from "@/app/lib/sprites";

// Cartão das telas de sala no estilo do jogo: borda de pedra da caverna, fundo escuro e
// um ícone em pixel art no título, para entender o cartão só de olhar.
export function MenuPanel({ icon, title, children, className = "" }: { icon: string; title: string; children: ReactNode; className?: string }) {
  const wall = useTilePattern(SHEETS.tiles, [["parede-frente"]]);
  return (
    <section
      aria-label={title}
      className={`flex flex-col p-2 shadow-[0_0_24px_rgba(168,85,247,0.35)] ${className}`}
      style={{ backgroundColor: "#4a3563", ...(wall && { backgroundImage: `url(${wall})`, backgroundSize: "48px", imageRendering: "pixelated" }) }}
    >
      <div className="flex flex-1 flex-col gap-3 bg-[#140d1c]/95 p-4 shadow-[inset_0_0_0_3px_#0e0914]">
        <h2 className="flex items-center gap-2 text-lg font-black uppercase tracking-widest text-white">
          <ItemIcon frame={icon} className="h-8 w-8" />
          {title}
        </h2>
        {children}
      </div>
    </section>
  );
}

// Fundo das telas de sala: o chão da caverna, escurecido nas bordas, com brilhos subindo.
export function CaveBackdrop({ children }: { children: ReactNode }) {
  const floor = useTilePattern(SHEETS.tiles, [["chao-0", "chao-1"], ["chao-2", "chao-3"]]);
  return (
    <main
      className="relative flex min-h-dvh flex-col items-center gap-5 overflow-y-auto overflow-x-hidden px-3 py-6 sm:px-6"
      style={{ backgroundColor: "#22172d", ...(floor && { backgroundImage: `url(${floor})`, backgroundSize: "96px", imageRendering: "pixelated" }) }}
    >
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 bg-[radial-gradient(circle_at_50%_35%,transparent_0%,rgba(11,7,16,0.55)_55%,rgba(11,7,16,0.95)_100%)]" />
      <div aria-hidden="true" className="pointer-events-none fixed inset-0">
        {Array.from({ length: 18 }, (_, i) => (
          <span key={i} className="menu-spark" style={{ left: `${(i * 53) % 100}%`, animationDelay: `${(i * 610) % 6000}ms`, animationDuration: `${6 + (i % 5)}s` }} />
        ))}
      </div>
      <div className="relative flex w-full max-w-6xl flex-col items-center gap-5">{children}</div>
    </main>
  );
}

// Título do jogo, grande, em letras de bloco com brilho roxo.
export function GameTitle() {
  return (
    <h1 className="game-title text-center text-5xl font-black uppercase tracking-[0.12em] text-white sm:text-7xl">
      Your <span className="text-[#c084fc]">Magic</span>
    </h1>
  );
}
