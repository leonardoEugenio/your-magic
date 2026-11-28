"use client";

import type { PlayerView } from "@/app/types/cave";

type CaveHudProps = {
  view: PlayerView;
};

export function CaveHud({ view }: CaveHudProps) {
  return (
    <div className="flex items-center gap-6">
      <p>Pontos de construção: {view.points}</p>
      <span
        role="img"
        aria-label="Seta para a bandeira inimiga"
        data-angle={view.arrowAngle}
        className="inline-block text-2xl"
        style={{ transform: `rotate(${view.arrowAngle}deg)` }}
      >
        →
      </span>
    </div>
  );
}
