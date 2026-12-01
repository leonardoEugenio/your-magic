"use client";

import type { CSSProperties } from "react";
import { ArrowIcon } from "@/app/components/cave/hud-icons";
import { VIEW_BOX_STYLE, VISIBLE_HEIGHT_CELLS, VISIBLE_WIDTH_CELLS } from "@/app/lib/view-box";
import type { PlayerView } from "@/app/types/cave";

// Setas dos parceiros: quem do seu time saiu da área que você enxerga (a caixa 16:9 igual
// para todos, view-box.ts) aparece na borda dela, na direção dele, com o nome e a
// distância. Quando ele entra na área, a seta some e fica só o nome em cima do boneco.
// `zoom`: a mira com luneta afasta ou aproxima a tela, e a área visível cresce ou encolhe junto.

// Até onde, do meio até a borda da caixa, as setas vão (em fração dela). A de baixo fica
// mais perto do meio para não esconder atrás da barra de armas.
const EDGE = { x: 0.44, y: 0.34 };

export function AllyMarkers({ view, zoom = 1 }: { view: PlayerView; zoom?: number }) {
  const self = view.selfAt;
  if (!self || view.match) return null;
  const halfW = (VISIBLE_WIDTH_CELLS * zoom) / 2;
  const halfH = (VISIBLE_HEIGHT_CELLS * zoom) / 2;
  const away = (view.allies ?? []).filter((ally) => Math.abs(ally.x - self.x) > halfW || Math.abs(ally.y - self.y) > halfH);
  return (
    <div aria-label="Parceiros fora da tela" className="pointer-events-none fixed inset-0 z-10 grid place-items-center">
      <div className="relative" style={VIEW_BOX_STYLE}>
        {away.map((ally) => <AllyArrow key={ally.username} ally={ally} self={self} />)}
      </div>
    </div>
  );
}

function AllyArrow({ ally, self }: { ally: { username: string; x: number; y: number }; self: { x: number; y: number } }) {
  const angle = Math.atan2(ally.y - self.y, ally.x - self.x);
  const reach = Math.min(EDGE.x / Math.max(1e-6, Math.abs(Math.cos(angle))), EDGE.y / Math.max(1e-6, Math.abs(Math.sin(angle))));
  const style = { left: `${50 + Math.cos(angle) * reach * 100}%`, top: `${50 + Math.sin(angle) * reach * 100}%` } as CSSProperties;
  const distance = Math.round(Math.hypot(ally.x - self.x, ally.y - self.y));
  return (
    <span className="absolute flex -translate-x-1/2 -translate-y-1/2 flex-col items-center gap-0.5" style={style}>
      <span className="grid h-8 w-8 place-items-center rounded-full border-2 border-sky-300/80 bg-[#1c1326]/85" style={{ transform: `rotate(${(angle * 180) / Math.PI}deg)` }}>
        <ArrowIcon className="h-5 w-5" />
      </span>
      <span className="whitespace-nowrap border border-sky-300/60 bg-[#1c1326]/85 px-1 text-[10px] font-bold text-sky-100">
        {ally.username} · {distance} m
      </span>
    </span>
  );
}
