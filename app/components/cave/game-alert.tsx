"use client";

import { useEffect, useState, type CSSProperties } from "react";
import { ItemIcon } from "@/app/components/cave/item-icon";
import { NOTICE_INFO, type NoticeTone } from "@/app/lib/notice-info";
import { buildingSheet, type Team } from "@/app/lib/sprites";
import type { NoticeCode } from "@/app/types/notice";

// Aviso grande do jogo (pique bandeira, mineradora, bateria): desce logo abaixo do placar
// pendurado no topo (be44; em tela estreita o placar cabe no topo) com um quique, numa moldura de pedra na cor do tipo (vermelho pulsando é
// alerta, dourado é boa notícia, roxo é só informação), com o desenho do assunto, o
// título bem grande e uma barra que esvazia até ele sumir. Clicar fecha na hora.

export const ALERT_MS = 4200;

export const TONES: Record<NoticeTone, { frame: string; glow: string; title: string; bar: string }> = {
  alarm: { frame: "#ef4444", glow: "rgba(239, 68, 68, 0.65)", title: "#fecaca", bar: "#ef4444" },
  good: { frame: "#fbbf24", glow: "rgba(251, 191, 36, 0.55)", title: "#fde68a", bar: "#fbbf24" },
  info: { frame: "#a78bfa", glow: "rgba(167, 139, 250, 0.45)", title: "#ede9fe", bar: "#a78bfa" },
};

// Avisos que, ao sair, encolhem e sobem até a faixa do alto (a mineradora ligada).
const DOCKS: NoticeCode[] = ["MINER_ON_ENEMY", "MINER_ON_OWN"];
const DOCK_MS = 600;

export function GameAlert({ code, team, onClose }: { code: NoticeCode; team: Team; onClose: () => void }) {
  const info = NOTICE_INFO[code];
  const tone = TONES[info.tone];
  const docks = DOCKS.includes(code);
  const [leaving, setLeaving] = useState(false);
  useEffect(() => {
    // Na hora de sair, o aviso da mineradora encolhe e sobe; os outros só somem.
    const timer = window.setTimeout(() => (docks ? setLeaving(true) : onClose()), ALERT_MS);
    return () => window.clearTimeout(timer);
  }, [onClose, docks]);
  useEffect(() => {
    if (!leaving) return;
    const timer = window.setTimeout(onClose, DOCK_MS);
    return () => window.clearTimeout(timer);
  }, [leaving, onClose]);

  const enemy: Team = team === "vermelho" ? "azul" : "vermelho";
  const icon = "item" in info.icon
    ? <ItemIcon frame={info.icon.item} className="h-14 w-14" />
    : <ItemIcon frame="bandeira-0" sheet={buildingSheet(info.icon.flag === "mine" ? team : enemy)} className="h-16 w-11" />;

  return (
    <div className="pointer-events-none fixed inset-x-0 top-16 z-40 flex justify-center px-3 md:top-[7.5rem]">
      <button
        type="button"
        role="alert"
        aria-label={info.title}
        onClick={() => (docks ? setLeaving(true) : onClose())}
        className={`game-alert pointer-events-auto relative flex w-full max-w-xl items-center gap-4 border-4 bg-[#1c1326]/95 px-4 py-3 text-left ${info.tone === "alarm" ? "game-alert-alarm" : ""} ${leaving ? "game-alert-dock" : ""}`}
        style={{ borderColor: tone.frame, "--alert-glow": tone.glow, boxShadow: `0 0 0 4px #0e0914, 0 0 28px ${tone.glow}` } as CSSProperties}
      >
        <span className="game-alert-icon grid h-16 w-16 shrink-0 place-items-center border-4 border-[#0e0914] bg-[#2a1f36]">{icon}</span>
        <span className="flex min-w-0 flex-col gap-1">
          <strong className="text-2xl font-black uppercase tracking-wider sm:text-3xl" style={{ color: tone.title, textShadow: "0 3px 0 #0e0914" }}>
            {info.title}
          </strong>
          <span className="text-sm text-violet-100 sm:text-base">{info.message}</span>
        </span>
        <span aria-hidden="true" className="absolute inset-x-0 bottom-0 h-1 bg-black/50">
          <span className="game-alert-timer block h-full" style={{ background: tone.bar, animationDuration: `${ALERT_MS}ms` }} />
        </span>
      </button>
    </div>
  );
}
