"use client";

import { useEffect, useRef } from "react";
import { CloseIcon } from "@/app/components/cave/hud-icons";
import { ShopFrame } from "@/app/components/cave/shop-frame";
import { useTeamExplored } from "@/app/hooks/use-team-explored";
import { drawMap } from "@/app/lib/map-drawing";
import { MAP_HEIGHT, MAP_WIDTH, type PlayerView } from "@/app/types/cave";

// Mapa inteiro (tecla M): tudo escuro, menos o que o seu time já explorou. Mostra
// você, os parceiros com o nome, a sua bandeira e a inimiga só se a casa dela já foi
// vista. Aberto, as teclas do jogo ficam paradas (olhar o mapa custa ficar parado).

const CELL = 7;

export function WorldMap({ view, onClose }: { view: PlayerView; onClose: () => void }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const explored = useTeamExplored(view);

  useEffect(() => {
    const ctx = canvas.current?.getContext("2d");
    if (ctx) drawMap(ctx, view, explored, { x: 0, y: 0, w: MAP_WIDTH, h: MAP_HEIGHT }, CELL, true);
  }, [view, explored]);

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center overflow-auto bg-cave-void/85 p-3 sm:p-6">
      <ShopFrame label="Mapa">
        <MapHeader onClose={onClose} />
        <canvas ref={canvas} width={MAP_WIDTH * CELL} height={MAP_HEIGHT * CELL} aria-label="Mapa explorado pelo seu time" role="img" className="h-auto w-full border-4 border-[#0e0914]" style={{ imageRendering: "pixelated" }} />
      </ShopFrame>
    </div>
  );
}

function MapHeader({ onClose }: { onClose: () => void }) {
  return (
    <header className="flex items-center gap-3 bg-cave-void/80 px-3 py-2">
      <h2 className="text-2xl font-extrabold uppercase tracking-widest text-white">Mapa</h2>
      <p className="hidden text-xs text-violet-300 sm:block">Só o que o seu time já explorou · a bandeira inimiga aparece quando alguém do time achar a casa dela</p>
      <button type="button" aria-label="Fechar o mapa" title="Fechar (M ou Esc)" onClick={onClose} className="ml-auto grid h-10 w-10 place-items-center border-4 border-cave-stone bg-cave-panel hover:border-red-400 hover:bg-red-900/70">
        <CloseIcon className="h-4 w-4" />
      </button>
    </header>
  );
}
