"use client";

import type { PlayerView } from "@/app/types/cave";
import { ResourceAmount } from "@/app/components/cave/resource-amount";
import { ArrowIcon } from "./hud-icons";

type CaveHudProps = {
  view: PlayerView;
  onSwitchTeam: () => void;
  // Abre o catálogo da loja (de qualquer lugar; só compra perto dela).
  onOpenCatalog: () => void;
  // Abre o menu de cheats de teste (só em desenvolvimento).
  onOpenCheats?: () => void;
};

// Faixa única no topo (máx. 64 px). O recuo respeita a área segura do celular.
export function CaveHud({ view, onSwitchTeam, onOpenCatalog, onOpenCheats = () => {} }: CaveHudProps) {
  return (
    <header
      data-hud="top"
      className="relative z-20 box-border flex h-14 w-full shrink-0 items-center justify-center gap-2 overflow-hidden bg-gradient-to-b from-cave-void/85 to-cave-void/30 px-3 text-sm text-[#e9d5ff] sm:gap-4 sm:text-base"
      style={{
        paddingTop: "env(safe-area-inset-top)",
        paddingLeft: "max(0.75rem, env(safe-area-inset-left))",
        paddingRight: "max(0.75rem, env(safe-area-inset-right))",
        height: "calc(3.5rem + env(safe-area-inset-top))",
      }}
    >
      {/* Os seus recursos, juntos. O que o armazém guarda aparece no quadro à esquerda (BaseStock). */}
      <div data-hud="own-resources" className="flex min-w-0 items-center gap-3 rounded-full border-2 border-cave-stone/80 bg-cave-panel/80 px-3 py-1 shadow-[0_0_10px_rgba(168,85,247,0.35)]">
        <ResourceAmount icon="material" label="Materiais" amount={view.points} />
        <ResourceAmount icon="industrial" label="Material industrial" amount={view.industrial ?? 0} />
      </div>
      <span
        role="img"
        aria-label="Seta para a bandeira inimiga"
        data-angle={view.arrowAngle}
        className="inline-flex h-8 w-8 shrink-0 items-center justify-center"
        style={{ transform: `rotate(${view.arrowAngle}deg)` }}
      >
        <ArrowIcon className="h-7 w-7" />
      </span>
      <button
        title="Catálogo da loja (L)"
        onClick={(event) => {
          // Sem foco no botão, o Espaço do jogo não o aciona de novo.
          event.currentTarget.blur();
          onOpenCatalog();
        }}
        className="shrink-0 rounded-lg border-2 border-amber-300/70 bg-amber-700/80 px-3 py-1 text-white hover:brightness-125 active:translate-y-0.5 active:brightness-75"
      >
        Catálogo
      </button>
      {process.env.NODE_ENV !== "production" && (
        <button
          aria-pressed={(view.cheats?.length ?? 0) > 0}
          title="Cheats de teste"
          onClick={(event) => {
            // Sem foco no botão, o Espaço do jogo não o aciona de novo.
            event.currentTarget.blur();
            onOpenCheats();
          }}
          className={`shrink-0 rounded-lg border-2 px-3 py-1 text-white hover:brightness-125 active:translate-y-0.5 active:brightness-75 ${
            view.cheats?.length ? "border-emerald-300 bg-emerald-700/80" : "border-emerald-400/50 bg-emerald-950/70"
          }`}
        >
          Cheats{view.cheats?.length ? ` (${view.cheats.length})` : ""}
        </button>
      )}
      <button
        onClick={(event) => {
          // Sem foco no botão, o Espaço do jogo não o aciona de novo.
          event.currentTarget.blur();
          onSwitchTeam();
        }}
        className="shrink-0 rounded-lg border-2 border-violet-400/70 bg-violet-800/80 px-3 py-1 text-white shadow-[0_0_10px_rgba(168,85,247,0.45)] hover:brightness-125 active:translate-y-0.5 active:brightness-75 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:brightness-100"
      >
        Trocar de time
      </button>
    </header>
  );
}
