"use client";

import { useEffect, useState } from "react";
import { ItemIcon } from "@/app/components/cave/item-icon";
import { highlightFrame, TEXT_SHADOW } from "@/app/components/cave/highlight";
import type { PlayerView } from "@/app/types/cave";

// be63: faixa no alto enquanto a mineradora recarrega depois de uma extração: quanto falta
// para aceitar outra bateria. A tela só a monta durante a espera.
export function MinerReload({ view }: { view: PlayerView }) {
  const remaining = view.minerReload?.remainingMs ?? 0;
  // A contagem corre aqui entre uma view e outra, a partir do último valor do servidor.
  const [left, setLeft] = useState(remaining);
  useEffect(() => {
    const start = Date.now();
    const tick = () => setLeft(Math.max(0, remaining - (Date.now() - start)));
    const first = window.setTimeout(tick, 0);
    const clock = window.setInterval(tick, 250);
    return () => {
      window.clearTimeout(first);
      window.clearInterval(clock);
    };
  }, [remaining]);
  if (!view.minerReload || view.match) return null;

  const seconds = Math.ceil(left / 1000);
  return (
    <div className="pointer-events-none flex justify-center">
      <div role="timer" aria-label={`Mineradora recarregando: faltam ${seconds} segundos`} className="help-pop flex items-center gap-2 border-4 bg-[#1c1326]/95 py-1 pl-1.5 pr-3" style={highlightFrame("action")}>
        <ItemIcon frame="bateria" className="h-9 w-9" />
        <span className="text-lg font-black uppercase tracking-wider text-violet-100" style={{ textShadow: TEXT_SHADOW }}>
          Nova bateria em {seconds} s
        </span>
      </div>
    </div>
  );
}
