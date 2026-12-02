"use client";

import { useEffect, useRef, useState } from "react";
import { ItemIcon } from "@/app/components/cave/item-icon";
import { highlightFrame, TEXT_SHADOW } from "@/app/components/cave/highlight";
import type { PlayerView } from "@/app/types/cave";

// Faixa pequena no alto da área do jogo enquanto a mineradora está ligada: de quem é a
// bateria (vermelho se é do inimigo, dourado se é do seu time), o tempo que falta e uma
// barra esvaziando até ela desligar. Ela nasce do aviso grande, que encolhe e sobe até
// aqui (`hidden` enquanto o aviso ainda está na tela).

const two = (n: number) => String(n).padStart(2, "0");

export function MinerTimer({ view, hidden }: { view: PlayerView; hidden: boolean }) {
  const timer = view.minerTimer;
  // A contagem corre aqui entre uma view e outra, a partir do último valor do servidor.
  const remaining = timer?.remainingMs;
  const stamp = useRef({ remaining: remaining ?? 0, at: 0 });
  const [ticking, setTicking] = useState<number | null>(null);
  useEffect(() => {
    stamp.current = { remaining: remaining ?? 0, at: Date.now() };
  }, [remaining]);
  useEffect(() => {
    const clock = window.setInterval(() => setTicking(stamp.current.remaining - (Date.now() - stamp.current.at)), 250);
    return () => window.clearInterval(clock);
  }, []);
  if (!timer || hidden || view.match) return null;

  const left = Math.max(0, ticking ?? timer.remainingMs);
  const enemy = timer.team !== view.team;
  const seconds = Math.ceil(left / 1000);
  const tone = enemy ? { border: "#ef4444", text: "#fecaca", bar: "#ef4444" } : { border: "#fbbf24", text: "#fde68a", bar: "#fbbf24" };
  return (
    <div className="pointer-events-none flex justify-center">
      <div role="timer" aria-label={`${enemy ? "Mineradora inimiga" : "Sua mineradora"} ligada: faltam ${seconds} segundos`} data-tone={enemy ? "danger" : "action"} className="miner-timer help-pop relative flex items-center gap-2 border-4 bg-[#1c1326]/95 py-1 pl-1.5 pr-3" style={highlightFrame(enemy ? "danger" : "action")}>
        <ItemIcon frame="bateria" className="h-9 w-9" />
        <span className="flex flex-col leading-tight">
          <span className="text-lg font-black uppercase tracking-wider" style={{ color: tone.text, textShadow: TEXT_SHADOW }}>{enemy ? "Mineradora inimiga ligada" : "Sua mineradora ligada"}</span>
          <span className="font-mono text-lg font-black text-white" style={{ textShadow: TEXT_SHADOW }}>{Math.floor(seconds / 60)}:{two(seconds % 60)}</span>
        </span>
        <span aria-hidden="true" className="absolute inset-x-0 bottom-0 h-1 bg-black/60">
          <span className="block h-full transition-[width] duration-300 ease-linear" style={{ width: `${(left / timer.totalMs) * 100}%`, background: tone.bar }} />
        </span>
      </div>
    </div>
  );
}
