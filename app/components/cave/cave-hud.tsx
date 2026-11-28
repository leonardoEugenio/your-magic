"use client";

import type { PlayerView } from "@/app/types/cave";

type CaveHudProps = {
  view: PlayerView;
  onSwitchTeam: () => void;
};

export function CaveHud({ view, onSwitchTeam }: CaveHudProps) {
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
      <button
        onClick={(event) => {
          // Sem foco no botão, o Espaço do jogo não o aciona de novo.
          event.currentTarget.blur();
          onSwitchTeam();
        }}
        className="rounded border border-neutral-500 px-3 py-1"
      >
        Trocar de time
      </button>
    </div>
  );
}
