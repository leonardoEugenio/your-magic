"use client";

import type { PlayerView } from "@/app/types/cave";
import { ResourceAmount } from "@/app/components/cave/resource-amount";
import { ItemIcon } from "@/app/components/cave/item-icon";
import { PerfStats } from "@/app/components/cave/perf-stats";
import { SHEETS } from "@/app/lib/sprites";
import { ArrowIcon } from "./hud-icons";

type CaveHudProps = {
  view: PlayerView;
  // O menu do jogo (Cheats, Trocar de time, Sair da sala) está aberto?
  menuOpen?: boolean;
  onOpenMenu?: () => void;
};

// Pílula de pedra roxa do topo, no estilo da moldura da loja (borda escura, cantos retos).
const HUD_STONE = "border-[3px] border-[#1c1326] bg-[#4a3563]/90 shadow-[inset_0_-3px_0_rgba(0,0,0,0.35)]";

// Faixa única no topo (máx. 64 px), em três colunas: desempenho à esquerda, recursos no meio e o
// botão do menu à direita. O recuo respeita a área segura do celular.
export function CaveHud({ view, menuOpen = false, onOpenMenu = () => {} }: CaveHudProps) {
  return (
    <header
      data-hud="top"
      className="relative z-20 box-border grid h-14 w-full shrink-0 grid-cols-[1fr_auto_1fr] items-center gap-2 overflow-hidden bg-gradient-to-b from-cave-void/85 to-cave-void/30 px-3 text-sm text-[#e9d5ff] sm:gap-4 sm:text-base"
      style={{
        paddingTop: "env(safe-area-inset-top)",
        paddingLeft: "max(0.75rem, env(safe-area-inset-left))",
        paddingRight: "max(0.75rem, env(safe-area-inset-right))",
        height: "calc(3.5rem + env(safe-area-inset-top))",
      }}
    >
      <PerfStats className={`justify-self-start px-2 py-1 ${HUD_STONE}`} />

      {/* Os seus recursos, juntos, e a seta para a bandeira inimiga. O que o armazém guarda aparece no quadro à esquerda (BaseStock). */}
      <div data-hud="own-resources" className={`flex min-w-0 items-center gap-3 px-3 py-0.5 ${HUD_STONE}`}>
        <ResourceAmount icon="material" label="Materiais" amount={view.points} />
        <span aria-hidden="true" className="h-5 w-[3px] bg-[#1c1326]" />
        <ResourceAmount icon="industrial" label="Material industrial" amount={view.industrial ?? 0} />
        <span
          role="img"
          aria-label="Seta para a bandeira inimiga"
          data-angle={view.arrowAngle}
          className="inline-flex h-8 w-8 shrink-0 items-center justify-center"
          style={{ transform: `rotate(${view.arrowAngle}deg)` }}
        >
          <ArrowIcon className="h-7 w-7" />
        </span>
      </div>

      <button
        type="button"
        aria-label="Menu"
        aria-haspopup="dialog"
        aria-expanded={menuOpen}
        title="Menu (Esc)"
        onClick={(event) => {
          // Sem foco no botão, o Espaço do jogo não o aciona de novo.
          event.currentTarget.blur();
          onOpenMenu();
        }}
        className={`flex h-10 w-10 shrink-0 items-center justify-center justify-self-end hover:brightness-125 active:translate-y-0.5 active:brightness-75 ${HUD_STONE}`}
      >
        <ItemIcon sheet={SHEETS.hudTopo} frame="menu" className="h-8 w-8" />
      </button>
    </header>
  );
}
