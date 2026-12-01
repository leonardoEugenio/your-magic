"use client";

import { useEffect, useState } from "react";
import { deathReason } from "@/app/lib/death-info";
import type { DeathView } from "@/app/types/cave";

type DeathScreenProps = { death: DeathView; onRespawn: () => void };

// Tela de morte: o mapa continua à vista (parado onde o jogador caiu) e só o
// aviso fica por cima, no alto, com o tempo para renascer. Quando o tempo
// acaba, Espaço, Enter ou o botão renascem.
export function DeathScreen({ death, onRespawn }: DeathScreenProps) {
  // O servidor manda o tempo que falta; a contagem corre aqui a partir de quando a tela montou (a página troca a `key` a cada view).
  const [endsAt] = useState(() => performance.now() + death.remainingMs);
  const [now, setNow] = useState(() => performance.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(performance.now()), 100);
    return () => clearInterval(timer);
  }, []);
  const seconds = Math.max(0, Math.ceil((endsAt - now) / 1000));
  const ready = seconds === 0;

  useEffect(() => {
    if (!ready) return;
    function onKey(event: KeyboardEvent) {
      if (event.key !== " " && event.key !== "Enter") return;
      event.preventDefault();
      if (!event.repeat) onRespawn();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [ready, onRespawn]);

  return (
    <div data-death-screen role="alert" className="pointer-events-none absolute inset-x-0 top-6 z-20 flex flex-col items-center gap-2 px-4 text-center">
      <h2 className="text-4xl font-extrabold text-red-400 drop-shadow-[0_2px_6px_rgba(0,0,0,0.9)] sm:text-5xl">Você morreu</h2>
      <p className="rounded bg-black/60 px-3 py-1 text-base text-violet-100 sm:text-lg">{deathReason(death)}</p>
      {ready ? (
        <button
          type="button"
          autoFocus
          onClick={(event) => {
            event.currentTarget.blur();
            onRespawn();
          }}
          className="pointer-events-auto rounded-lg border-2 border-emerald-300 bg-emerald-700/90 px-5 py-2 text-lg font-semibold text-white shadow-[0_0_12px_rgba(52,211,153,0.5)] hover:brightness-125 active:translate-y-0.5"
        >
          Renascer (Espaço)
        </button>
      ) : (
        <p className="rounded bg-black/60 px-4 py-1 text-xl font-bold text-cave-gold">
          Renascer em <span data-death-seconds>{seconds}</span>s
        </p>
      )}
    </div>
  );
}
