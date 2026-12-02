"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { currentPing, subscribePing } from "@/app/lib/net-stats";
import { currentQuality, subscribeQuality } from "@/app/lib/quality";

// Indicadores de desempenho (no topo, à esquerda): quadros por segundo do
// navegador e ping até o servidor. Atualizam duas vezes por segundo.
const FPS_WINDOW_MS = 500;

function useFps(): number | null {
  const [fps, setFps] = useState<number | null>(null);
  useEffect(() => {
    let frames = 0;
    let since = performance.now();
    let id = requestAnimationFrame(function count(now) {
      frames += 1;
      if (now - since >= FPS_WINDOW_MS) {
        setFps(Math.round((frames * 1000) / (now - since)));
        frames = 0;
        since = now;
      }
      id = requestAnimationFrame(count);
    });
    return () => cancelAnimationFrame(id);
  }, []);
  return fps;
}

function tone(good: boolean, ok: boolean): string {
  if (good) return "text-emerald-400";
  return ok ? "text-amber-300" : "text-red-400";
}

// `className`: a moldura de quem a coloca (no topo, a pílula de pedra do CaveHud).
export function PerfStats({ className = "" }: { className?: string }) {
  const fps = useFps();
  const ping = useSyncExternalStore(subscribePing, currentPing, () => null);
  const quality = useSyncExternalStore(subscribeQuality, currentQuality, () => "alta");
  return (
    <div data-perf-stats aria-label="Desempenho" className={`pointer-events-none flex gap-3 font-mono text-xs text-violet-100 ${className}`}>
      <span>
        FPS <strong className={fps === null ? "" : tone(fps >= 55, fps >= 30)}>{fps ?? "–"}</strong>
      </span>
      <span>
        Ping <strong className={ping === null ? "" : tone(ping < 80, ping < 150)}>{ping === null ? "–" : `${ping} ms`}</strong>
      </span>
      {quality === "leve" && <span title="O computador estava no limite: o jogo passou a desenhar menos efeitos" className="hidden sm:inline">Gráficos leves</span>}
    </div>
  );
}
