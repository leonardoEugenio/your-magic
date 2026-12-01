"use client";

import type { PlayerView } from "@/app/types/cave";

// Faixa do pique bandeira embaixo da área do jogo, para quem está com a bandeira
// inimiga: o que fazer e como soltar. (A sua bandeira fora de casa aparece na seta
// do alto, flag-arrow.tsx.)
export function FlagStatus({ view }: { view: PlayerView }) {
  if (view.match || !view.self.carryingFlag) return null;
  return (
    <p role="status" className="flag-banner absolute inset-x-0 bottom-2 z-20 mx-auto w-fit max-w-[95%] border-4 border-[#fbbf24] bg-[#1c1326]/90 px-3 py-1 text-center text-sm font-bold text-[#fde68a] shadow-[0_0_12px_#fbbf24]">
      Você está com a bandeira! Leve ela para dentro da sua casa · <kbd className="rounded-sm border-b-2 border-[#0e0914] bg-[#3b2a4f] px-1 font-mono text-white">G</kbd> solta
    </p>
  );
}
