"use client";

import { useEffect } from "react";
import { WEAPON_TYPE_LABEL } from "@/app/components/cave/weapon-bar";
import { WeaponGlyph } from "@/app/components/cave/weapon-glyph";
import type { SlotView } from "@/app/types/weapon";

// Quanto tempo o cartão fica na tela antes de sumir sozinho.
export const REVEAL_DURATION_MS = 2500;

type ForgeRevealProps = {
  slot: SlotView;
  onClose: () => void;
};

// Cartão da arma recém-criada, no centro da caverna (be10). Some sozinho ou ao
// ser clicado; fora do cartão os cliques e as teclas continuam indo para o jogo.
export function ForgeReveal({ slot, onClose }: ForgeRevealProps) {
  useEffect(() => {
    const timer = setTimeout(onClose, REVEAL_DURATION_MS);
    return () => clearTimeout(timer);
  }, [onClose]);

  return (
    <div role="status" aria-label="Arma criada" className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center">
      <button
        type="button"
        onClick={onClose}
        tabIndex={-1}
        className="forge-reveal pointer-events-auto flex w-60 flex-col items-center gap-1 border-4 border-cave-gold bg-cave-panel px-4 py-3 text-center text-violet-100 shadow-[0_0_0_2px_#1a1025,0_0_24px_#fbbf24]"
      >
        <span className="text-xs uppercase tracking-widest text-cave-gold">Arma criada!</span>
        <svg data-icon="weapon" viewBox="0 0 20 20" shapeRendering="crispEdges" aria-hidden="true" className="h-16 w-16">
          <WeaponGlyph handX={10} weapon={slot.name} weaponType={slot.weaponType} />
        </svg>
        <strong className="text-lg leading-tight">{slot.name}</strong>
        <span className="text-xs">Tipo: {WEAPON_TYPE_LABEL[slot.weaponType]}</span>
        <span className="text-sm font-semibold text-cave-gold">custa {slot.price} pontos de matéria</span>
      </button>
    </div>
  );
}
