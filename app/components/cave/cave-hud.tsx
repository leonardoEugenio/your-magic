"use client";

import type { PlayerView } from "@/app/types/cave";
import { HealthBar } from "./health-bar";
import { ArrowIcon, MatterIcon, ShadeIcon } from "./hud-icons";

type CaveHudProps = {
  view: PlayerView;
  onSwitchTeam: () => void;
  // Sombra da visão ligada ou desligada (be13).
  shadow?: boolean;
  onToggleShadow?: () => void;
  // Abre a loja de armas e equipamentos (be14).
  onOpenShop?: () => void;
  // Abre o menu de cheats de teste (só em desenvolvimento).
  onOpenCheats?: () => void;
};

// Faixa única no topo (máx. 64 px). O recuo respeita a área segura do celular.
export function CaveHud({ view, onSwitchTeam, shadow = true, onToggleShadow = () => {}, onOpenShop = () => {}, onOpenCheats = () => {} }: CaveHudProps) {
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
      <HealthBar health={view.self.health} />
      <div className="flex min-w-0 items-center gap-2 rounded-full border-2 border-cave-stone/80 bg-cave-panel/80 px-3 py-1 shadow-[0_0_10px_rgba(168,85,247,0.35)]">
        <MatterIcon className="h-6 w-6 shrink-0" />
        <p className="truncate">
          Pontos de matéria: <strong className="font-bold text-cave-gold">{view.points}</strong>
        </p>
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
        aria-pressed={shadow}
        title={shadow ? "Desligar a sombra" : "Ligar a sombra"}
        onClick={(event) => {
          // Sem foco no botão, o Espaço do jogo não o aciona de novo.
          event.currentTarget.blur();
          onToggleShadow();
        }}
        className={`flex shrink-0 items-center gap-1 rounded-lg border-2 px-2 py-1 text-white hover:brightness-125 active:translate-y-0.5 active:brightness-75 ${
          shadow ? "border-violet-400/70 bg-violet-800/80" : "border-cave-stone/80 bg-cave-panel/80 opacity-80"
        }`}
      >
        <ShadeIcon className="h-5 w-5" />
        {/* No celular só o ícone aparece; o nome continua para leitores de tela. */}
        <span className="sr-only sm:not-sr-only">Sombra</span>
      </button>
      <button
        title="Loja (B)"
        onClick={(event) => {
          // Sem foco no botão, o Espaço do jogo não o aciona de novo.
          event.currentTarget.blur();
          onOpenShop();
        }}
        className="shrink-0 rounded-lg border-2 border-amber-400/70 bg-amber-700/80 px-3 py-1 font-semibold text-white shadow-[0_0_10px_rgba(251,191,36,0.4)] hover:brightness-125 active:translate-y-0.5 active:brightness-75"
      >
        Loja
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
