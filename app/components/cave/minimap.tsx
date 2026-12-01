"use client";

import { useEffect, useRef } from "react";
import { useTeamExplored } from "@/app/hooks/use-team-explored";
import { drawMap } from "@/app/lib/map-drawing";
import type { PlayerView } from "@/app/types/cave";

// Minimapa no canto de cima, à direita: só os arredores (RADIUS células para cada
// lado), com o que o seu time já explorou, você no meio e os parceiros. O mapa
// inteiro fica no M.

const RADIUS = 15;
const CELL = 5;
const SIDE = (RADIUS * 2 + 1) * CELL;

export function Minimap({ view }: { view: PlayerView }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const explored = useTeamExplored(view);

  useEffect(() => {
    const ctx = canvas.current?.getContext("2d");
    if (!ctx || !view.selfAt) return;
    const center = { x: Math.round(view.selfAt.x), y: Math.round(view.selfAt.y) };
    drawMap(ctx, view, explored, { x: center.x - RADIUS, y: center.y - RADIUS, w: RADIUS * 2 + 1, h: RADIUS * 2 + 1 }, CELL);
  }, [view, explored]);

  if (view.match) return null;
  return (
    <div className="pointer-events-none absolute right-2 top-12 z-20 border-4 border-[#6b4f8a] bg-black shadow-[0_0_0_2px_#0e0914,0_0_12px_rgba(168,85,247,0.4)]">
      <canvas ref={canvas} width={SIDE} height={SIDE} aria-label="Minimapa" role="img" className="block h-24 w-24 sm:h-36 sm:w-36" style={{ imageRendering: "pixelated" }} />
      <span className="absolute bottom-0.5 right-1 text-[9px] font-bold text-violet-200 [text-shadow:1px_1px_0_#000]">
        <kbd className="rounded-sm bg-[#3b2a4f] px-1 font-mono">M</kbd> mapa
      </span>
    </div>
  );
}
