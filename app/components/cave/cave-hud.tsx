"use client";

import type { PlayerView } from "@/app/types/cave";
import { ArrowIcon, MatterIcon } from "./hud-icons";

type CaveHudProps = {
  view: PlayerView;
  onSwitchTeam: () => void;
};

// Faixa única no topo (máx. 64 px). O recuo respeita a área segura do celular.
export function CaveHud({ view, onSwitchTeam }: CaveHudProps) {
  return (
    <header
      data-hud="top"
      className="box-border flex h-14 w-full shrink-0 items-center justify-between gap-3 overflow-hidden border-b border-[#1c1326] bg-[#1a1025] px-3 text-sm text-[#e9d5ff] sm:text-base"
      style={{
        paddingTop: "env(safe-area-inset-top)",
        paddingLeft: "max(0.75rem, env(safe-area-inset-left))",
        paddingRight: "max(0.75rem, env(safe-area-inset-right))",
        height: "calc(3.5rem + env(safe-area-inset-top))",
      }}
    >
      <div className="flex min-w-0 items-center gap-2">
        <MatterIcon className="h-6 w-6 shrink-0" />
        <p className="truncate">Pontos de matéria: {view.points}</p>
      </div>
      <span
        role="img"
        aria-label="Seta para a bandeira inimiga"
        data-angle={view.arrowAngle}
        className="inline-flex h-8 w-8 shrink-0 items-center justify-center"
        style={{ transform: `rotate(${view.arrowAngle}deg)` }}
      >
        <ArrowIcon className="h-7 w-7" />
      </span>
      <button
        onClick={(event) => {
          // Sem foco no botão, o Espaço do jogo não o aciona de novo.
          event.currentTarget.blur();
          onSwitchTeam();
        }}
        className="shrink-0 rounded border-2 border-[#1c1326] bg-[#6b4f8a] px-3 py-1 text-white hover:brightness-125 active:translate-y-0.5 active:brightness-75 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:brightness-100"
      >
        Trocar de time
      </button>
    </header>
  );
}
