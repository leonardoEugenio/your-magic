"use client";

import type { CSSProperties } from "react";
import { ArrowIcon } from "@/app/components/cave/hud-icons";
import { VIEW_HEIGHT, VIEW_WIDTH, type PlayerView } from "@/app/types/cave";

// Setas dos parceiros: quem do seu time está fora da tela aparece na borda da área do
// jogo, na direção dele, com o nome e a distância. Quando ele entra na tela, a seta
// some e fica só o nome em cima do boneco (como já era).

const HALF_W = (VIEW_WIDTH - 1) / 2;
const HALF_H = (VIEW_HEIGHT - 1) / 2;
// Até onde, do meio até a borda, as setas vão (em fração da área do jogo).
const EDGE = { x: 0.44, y: 0.4 };

export function AllyMarkers({ view }: { view: PlayerView }) {
  const self = view.selfAt;
  if (!self || view.match) return null;
  const away = (view.allies ?? []).filter((ally) => Math.abs(ally.x - self.x) > HALF_W || Math.abs(ally.y - self.y) > HALF_H);
  return (
    <div aria-label="Parceiros fora da tela" className="pointer-events-none absolute inset-0 z-10">
      {away.map((ally) => {
        const angle = Math.atan2(ally.y - self.y, ally.x - self.x);
        const reach = Math.min(EDGE.x / Math.max(1e-6, Math.abs(Math.cos(angle))), EDGE.y / Math.max(1e-6, Math.abs(Math.sin(angle))));
        const style = { left: `${50 + Math.cos(angle) * reach * 100}%`, top: `${50 + Math.sin(angle) * reach * 100}%` } as CSSProperties;
        const distance = Math.round(Math.hypot(ally.x - self.x, ally.y - self.y));
        return (
          <span key={ally.username} className="absolute flex -translate-x-1/2 -translate-y-1/2 flex-col items-center gap-0.5" style={style}>
            <span className="grid h-8 w-8 place-items-center rounded-full border-2 border-sky-300/80 bg-[#1c1326]/85" style={{ transform: `rotate(${(angle * 180) / Math.PI}deg)` }}>
              <ArrowIcon className="h-5 w-5" />
            </span>
            <span className="whitespace-nowrap border border-sky-300/60 bg-[#1c1326]/85 px-1 text-[10px] font-bold text-sky-100">
              {ally.username} · {distance} m
            </span>
          </span>
        );
      })}
    </div>
  );
}
