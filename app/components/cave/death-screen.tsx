"use client";

import { useEffect, useState } from "react";
import { ItemIcon } from "@/app/components/cave/item-icon";
import { RESPAWN_MS } from "@/app/game/health";
import { deathReason } from "@/app/lib/death-info";
import type { DeathView } from "@/app/types/cave";

type DeathScreenProps = { death: DeathView; onRespawn: () => void };

// Tela de morte: o mapa continua à vista (parado onde o jogador caiu), com as bordas
// escurecidas de vermelho, e o aviso fica por cima, no alto, na mesma moldura de pedra dos
// avisos do jogo (game-alert.tsx): a lápide, o motivo e uma barra que esvazia até dar para
// renascer. Quando o tempo acaba, Espaço, Enter ou o botão renascem.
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
      // be60: o Enter é do chat, e o espaço escrito nele não renasce.
      if (event.key !== " " || event.target instanceof HTMLInputElement) return;
      event.preventDefault();
      if (!event.repeat) onRespawn();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [ready, onRespawn]);

  // Quanto do tempo de espera ainda falta (a barra esvazia até dar para renascer).
  const left = Math.min(1, Math.max(0, (endsAt - now) / RESPAWN_MS));

  return (
    <>
      <div aria-hidden="true" className="death-vignette pointer-events-none absolute inset-0 z-10" />
      <div data-death-screen role="alert" className="pointer-events-none absolute inset-x-0 top-16 z-20 flex justify-center px-3 md:top-[7.5rem]">
        <div className="relative flex w-full max-w-xl items-center gap-4 border-4 border-[#ef4444] bg-[#1c1326]/95 px-4 py-3 text-left" style={{ boxShadow: "0 0 0 4px #0e0914, 0 0 28px rgba(239, 68, 68, 0.65)" }}>
          <DeathText reason={deathReason(death)} ready={ready} seconds={seconds} onRespawn={onRespawn} />
          {!ready && (
            <span aria-hidden="true" className="absolute inset-x-0 bottom-0 h-1 bg-black/50">
              <span className="block h-full bg-[#ef4444]" style={{ width: `${left * 100}%` }} />
            </span>
          )}
        </div>
      </div>
    </>
  );
}

// O miolo do aviso: a lápide, o título, o motivo da morte e a contagem (ou o botão, quando já dá para renascer).
function DeathText({ reason, ready, seconds, onRespawn }: { reason: string; ready: boolean; seconds: number; onRespawn: () => void }) {
  return (
    <>
      <span className="grid h-16 w-16 shrink-0 place-items-center border-4 border-[#0e0914] bg-[#2a1f36]">
        <ItemIcon frame="lapide" className="h-14 w-14" />
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <h2 className="text-2xl font-black uppercase tracking-wider text-[#fecaca] sm:text-3xl" style={{ textShadow: "0 3px 0 #0e0914" }}>
          Você morreu
        </h2>
        <p className="text-sm text-violet-100 sm:text-base">{reason}</p>
        {ready ? (
          <button
            type="button"
            // Sem roubar o foco de quem está escrevendo no chat.
            ref={(button) => {
              if (!(document.activeElement instanceof HTMLInputElement)) button?.focus();
            }}
            onClick={(event) => {
              event.currentTarget.blur();
              onRespawn();
            }}
            className="menu-button menu-start pointer-events-auto mt-1 self-start bg-[#059669] px-5 py-2 text-base font-black uppercase tracking-widest text-white"
          >
            Renascer (Espaço)
          </button>
        ) : (
          <p className="text-base font-bold text-cave-gold sm:text-lg">
            Renascer em <span data-death-seconds>{seconds}</span>s
          </p>
        )}
      </div>
    </>
  );
}
