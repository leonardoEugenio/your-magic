"use client";

import type { ReactNode } from "react";
import type { PlayerView } from "@/app/types/cave";
import { ResourceAmount } from "@/app/components/cave/resource-amount";
import { ItemIcon } from "@/app/components/cave/item-icon";
import { PerfStats } from "@/app/components/cave/perf-stats";
import { ScoreBoard } from "@/app/components/cave/score-board";
import { SHEETS } from "@/app/lib/sprites";
import { ArrowIcon } from "./hud-icons";

type CaveHudProps = {
  view: PlayerView;
  // O menu do jogo (Cheats, Trocar de time, Sair da sala) está aberto?
  menuOpen?: boolean;
  onOpenMenu?: () => void;
};

// be44: topo em pixel art (folha hud/topo, pela imagem do usuário). Um pixel da arte vale 2 px de tela.
const PX = 2;
// A barra de pedra repete o quadro `trilho` (16 × 14) a tela toda; basta cobrir a tela mais larga.
const RAIL_TILES = 160;
// Losangos dourados presos ao friso, em % da largura (do lado direito, como na imagem).
const DIAMONDS = ["70%", "84%"];

// Pílula em 3 partes (pontas de 6 px da arte e o meio esticado): de pedra ou com moldura dourada.
function Pill({ gold = false, className = "", children, ...rest }: { gold?: boolean; className?: string; children: ReactNode } & Record<`data-${string}`, string>) {
  const kind = gold ? "pilula-ouro" : "pilula";
  return (
    <div {...rest} className={`relative flex items-center ${className}`} style={{ height: 16 * PX, paddingInline: 8 * PX }}>
      <span aria-hidden="true" className="absolute inset-0 flex">
        <ItemIcon sheet={SHEETS.hudTopo} frame={`${kind}-esq`} className="h-full shrink-0" style={{ width: 6 * PX }} />
        <ItemIcon sheet={SHEETS.hudTopo} frame={`${kind}-meio`} className="h-full flex-1" />
        <ItemIcon sheet={SHEETS.hudTopo} frame={`${kind}-dir`} className="h-full shrink-0" style={{ width: 6 * PX }} />
      </span>
      <span className="relative flex items-center gap-3">{children}</span>
    </div>
  );
}

// A barra de pedra com o friso dourado, atrás de tudo, e os losangos presos nela.
function Rail() {
  return (
    <span aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-1/2 flex -translate-y-1/2 overflow-hidden" style={{ height: 14 * PX }}>
      {Array.from({ length: RAIL_TILES }, (_, index) => (
        <ItemIcon key={index} sheet={SHEETS.hudTopo} frame="trilho" className="h-full shrink-0" style={{ width: 16 * PX }} />
      ))}
      {DIAMONDS.map((left) => (
        <ItemIcon key={left} sheet={SHEETS.hudTopo} frame="losango" className="absolute" style={{ left, top: 7 * PX, width: 9 * PX, height: 9 * PX }} />
      ))}
    </span>
  );
}

// Faixa do topo: a barra de pedra corre a tela toda; à esquerda a pílula de pedra com FPS e ping e a
// pílula dourada com os recursos (e a seta para a bandeira inimiga, ASM-307); no meio o placar,
// pendurado na barra (passa da altura do topo, por cima da área do jogo); à direita o botão do menu.
// O recuo respeita a área segura do celular.
export function CaveHud({ view, menuOpen = false, onOpenMenu = () => {} }: CaveHudProps) {
  return (
    <header
      data-hud="top"
      className="relative z-20 box-border flex h-14 w-full shrink-0 items-center gap-2 text-sm text-[#e9d5ff] sm:gap-3"
      style={{
        paddingTop: "env(safe-area-inset-top)",
        paddingLeft: "max(0.5rem, env(safe-area-inset-left))",
        paddingRight: "max(0.5rem, env(safe-area-inset-right))",
        height: "calc(3.5rem + env(safe-area-inset-top))",
      }}
    >
      <Rail />
      <Pill className="shrink-0">
        <PerfStats className="text-sm font-bold" />
      </Pill>

      {/* Os seus recursos, juntos. O que o armazém guarda aparece no quadro à esquerda (BaseStock). */}
      <Pill gold data-hud="own-resources" className="min-w-0 shrink-0">
        <ResourceAmount icon="material" label="Materiais" amount={view.points} />
        <span aria-hidden="true" className="h-5 w-[2px] bg-[#7a4a1c]" />
        <ResourceAmount icon="industrial" label="Material industrial" amount={view.industrial ?? 0} />
        <span
          role="img"
          aria-label="Seta para a bandeira inimiga"
          data-angle={view.arrowAngle}
          className="inline-flex h-6 w-6 shrink-0 items-center justify-center"
          style={{ transform: `rotate(${view.arrowAngle}deg)` }}
        >
          <ArrowIcon className="h-5 w-5" />
        </span>
      </Pill>

      {/* O placar pendurado no meio da barra. */}
      <div className="pointer-events-none absolute left-1/2 top-0 -translate-x-1/2" style={{ paddingTop: "env(safe-area-inset-top)" }}>
        <ScoreBoard view={view} />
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
        className="relative ml-auto flex shrink-0 items-center justify-center hover:brightness-125 active:translate-y-0.5 active:brightness-75"
        style={{ width: 24 * PX, height: 24 * PX }}
      >
        <ItemIcon sheet={SHEETS.hudTopo} frame="botao" className="absolute inset-0 h-full w-full" />
        <ItemIcon sheet={SHEETS.hudTopo} frame="menu" className="relative h-8 w-8" />
      </button>
    </header>
  );
}
