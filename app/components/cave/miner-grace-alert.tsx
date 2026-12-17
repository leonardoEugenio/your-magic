"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { ItemIcon } from "@/app/components/cave/item-icon";
import { TONES } from "@/app/components/cave/game-alert";
import type { PlayerView } from "@/app/types/cave";

// be51: ninguém do time no círculo da mineradora. O alerta, na moldura dos avisos do jogo (tom de
// alarme), mostra quanto falta para a missão ser perdida. A contagem corre aqui entre uma view e
// outra, a partir do último valor do servidor (como a faixa da mineradora). A tela só o monta durante
// o prazo, então cada prazo novo começa a contar do zero.

export const GRACE_ALERT_TEXT = "Fora do evento! Volte ao círculo ou a missão será perdida!";

const two = (n: number) => String(n).padStart(2, "0");

export function MinerGraceAlert({ view }: { view: PlayerView }) {
  const remaining = view.minerGrace?.remainingMs;
  const stamp = useRef({ remaining: remaining ?? 0, at: 0 });
  const [ticking, setTicking] = useState<number | null>(null);
  useEffect(() => {
    stamp.current = { remaining: remaining ?? 0, at: Date.now() };
  }, [remaining]);
  useEffect(() => {
    const clock = window.setInterval(() => setTicking(stamp.current.remaining - (Date.now() - stamp.current.at)), 250);
    return () => window.clearInterval(clock);
  }, []);
  if (!view.minerGrace || view.match) return null;

  const left = Math.max(0, ticking ?? view.minerGrace.remainingMs);
  const seconds = Math.ceil(left / 1000);
  const tone = TONES.alarm;
  return (
    <div className="flex w-full justify-center px-3">
    <div
      role="alert"
      aria-label={`${GRACE_ALERT_TEXT} Faltam ${seconds} segundos`}
      data-hud="miner-grace"
      className="game-alert game-alert-alarm relative flex w-full max-w-xl items-center gap-4 border-4 bg-[#1c1326]/95 px-4 py-3"
      style={{ borderColor: tone.frame, "--alert-glow": tone.glow, boxShadow: `0 0 0 4px #0e0914, 0 0 28px ${tone.glow}` } as CSSProperties}
    >
      <span className="game-alert-icon grid h-16 w-16 shrink-0 place-items-center border-4 border-[#0e0914] bg-[#2a1f36]">
        <ItemIcon frame="bateria" className="h-14 w-14" />
      </span>
      <span className="flex min-w-0 flex-col gap-1">
        <strong className="font-mono text-3xl font-black tracking-wider sm:text-4xl" style={{ color: tone.title, textShadow: "0 3px 0 #0e0914" }}>
          {two(Math.floor(seconds / 60))}:{two(seconds % 60)}
        </strong>
        <span className="text-sm text-violet-100 sm:text-base">{GRACE_ALERT_TEXT}</span>
      </span>
      <span aria-hidden="true" className="absolute inset-x-0 bottom-0 h-1 bg-black/50">
        <span className="block h-full transition-[width] duration-200 ease-linear" style={{ width: `${(left / view.minerGrace.totalMs) * 100}%`, background: tone.bar }} />
      </span>
    </div>
    </div>
  );
}
