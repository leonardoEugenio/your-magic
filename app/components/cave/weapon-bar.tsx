"use client";

import type { PlayerView } from "@/app/types/cave";

type WeaponBarProps = {
  view: PlayerView;
};

export function WeaponBar({ view }: WeaponBarProps) {
  return (
    <ol aria-label="Barra de armas" className="flex gap-1">
      {view.slots.map((weapon, index) => {
        const selected = index === view.selectedSlot;
        return (
          <li
            key={index}
            data-slot={index + 1}
            data-selected={selected}
            data-weapon={weapon ?? ""}
            className={`flex h-14 w-14 flex-col items-center justify-between rounded border-2 p-1 text-xs ${
              selected ? "border-amber-400 bg-amber-100 text-black" : "border-neutral-500 bg-neutral-100 text-neutral-700"
            }`}
          >
            <span className="self-start font-bold">{index + 1}</span>
            <span className="truncate">{weapon}</span>
          </li>
        );
      })}
    </ol>
  );
}
