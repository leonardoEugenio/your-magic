"use client";

import { ArrowIcon } from "@/app/components/cave/hud-icons";
import type { PlayerView } from "@/app/types/cave";

// Seta grande no alto da área do jogo, centralizada, enquanto a sua bandeira está
// fora de casa: aponta para quem está com ela (ou para onde ela caiu). Fica escondida
// enquanto o aviso grande está na tela, para não brigarem pelo mesmo lugar.
export function FlagArrow({ view, hidden }: { view: PlayerView; hidden: boolean }) {
  const mine = view.flagStates?.find((flag) => flag.team === view.team);
  if (hidden || view.match || !mine || mine.status === "base" || mine.angle === undefined) return null;
  const label = mine.status === "carried" ? `${mine.carrier ?? "Inimigo"} está com a sua bandeira` : "Sua bandeira caiu aqui";
  return (
    <div className="pointer-events-none flex flex-col items-center gap-1">
      <span
        role="img"
        aria-label={`Seta para a sua bandeira: ${label}`}
        data-angle={mine.angle}
        className="flag-arrow grid h-16 w-16 place-items-center rounded-full border-4 border-red-500/90 bg-[#1c1326]/85 shadow-[0_0_18px_rgba(239,68,68,0.6)]"
      >
        <span className="grid place-items-center transition-transform duration-150" style={{ transform: `rotate(${mine.angle}deg)` }}>
          <ArrowIcon className="h-11 w-11" />
        </span>
      </span>
      <span className="border-2 border-red-500/70 bg-[#1c1326]/85 px-2 py-0.5 text-xs font-bold text-red-200">{label}</span>
    </div>
  );
}
