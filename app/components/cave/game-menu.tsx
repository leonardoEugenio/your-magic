"use client";

import type { ReactNode } from "react";
import { ItemIcon } from "@/app/components/cave/item-icon";
import { ShopFrame } from "@/app/components/cave/shop-frame";
import { RosterTable } from "@/app/components/cave/roster-table";
import type { RosterEntry } from "@/app/types/cave";
import { SHEETS } from "@/app/lib/sprites";

type Props = {
  // "Cheats" só aparece fora de produção (a página decide).
  showCheats: boolean;
  // Quantos cheats estão ligados (aparece no botão).
  cheatsOn?: number;
  onCheats: () => void;
  onSwitchTeam: () => void;
  onLeave: () => void;
  onClose: () => void;
  // Tabela da sala (AC-448) e o nome de quem olha (a linha destacada).
  roster?: RosterEntry[];
  self?: string;
};

// Borda de pedra dos botões do menu (a cor de fundo vem de cada um).
const STONE_EDGE = "border-[3px] border-[#1c1326] shadow-[inset_0_-3px_0_rgba(0,0,0,0.35)]";

// Botão grande do menu, em pedra (roxa por padrão; `colors` troca o fundo e o texto): clareia por
// cima, afunda ao apertar e apaga desativado.
function MenuButton({ children, onClick, colors = "bg-[#4a3563] text-white" }: { children: ReactNode; onClick: () => void; colors?: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`w-full px-5 py-3 text-lg font-black uppercase tracking-widest hover:brightness-125 active:translate-y-0.5 active:brightness-75 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:brightness-100 ${STONE_EDGE} ${colors}`}
    >
      {children}
    </button>
  );
}

// Título do menu e o botão de fechar (o X de pixel art).
function MenuHeader({ onClose }: { onClose: () => void }) {
  return (
    <header className="flex items-center justify-between">
      <h2 className="text-xl font-black uppercase tracking-widest text-cave-gold">Menu</h2>
      <button type="button" aria-label="Fechar o menu" title="Fechar (Esc)" onClick={onClose} className={`flex h-9 w-9 items-center justify-center bg-[#4a3563] hover:brightness-125 active:translate-y-0.5 ${STONE_EDGE}`}>
        <ItemIcon sheet={SHEETS.hudTopo} frame="fechar" className="h-6 w-6" />
      </button>
    </header>
  );
}

// Os botões do menu, um embaixo do outro.
function MenuOptions({ showCheats, cheatsOn = 0, onCheats, onSwitchTeam, onLeave }: Omit<Props, "onClose" | "roster" | "self">) {
  return (
    <nav aria-label="Opções da sala" className="flex w-full shrink-0 flex-col gap-3 md:w-64">
      {showCheats && (
        <MenuButton onClick={onCheats} colors={cheatsOn > 0 ? "bg-[#4a3563] text-emerald-300" : undefined}>
          Cheats{cheatsOn > 0 ? ` (${cheatsOn})` : ""}
        </MenuButton>
      )}
      <MenuButton onClick={onSwitchTeam}>Trocar de time</MenuButton>
      <MenuButton onClick={onLeave} colors="bg-[#7f1d1d] text-white">
        Sair da sala
      </MenuButton>
    </nav>
  );
}

// Os botões e, ao lado (embaixo em tela estreita), a tabela da sala, rolando de lado se não couber.
function MenuBody({ roster, self, options }: { roster: RosterEntry[]; self: string; options: Omit<Props, "onClose" | "roster" | "self"> }) {
  return (
    <div className="flex flex-col gap-4 md:flex-row md:items-start">
      <MenuOptions {...options} />
      {roster.length > 0 && (
        <div className="min-w-0 flex-1 overflow-x-auto">
          <RosterTable roster={roster} self={self} />
        </div>
      )}
    </div>
  );
}

// Menu do jogo (Esc ou o ícone do topo), na moldura da loja. Cada botão fecha o menu e faz o que
// diz: quem fecha e abre as outras janelas é a página. Ao lado dos botões, a tabela da sala; em tela
// estreita ela vai para baixo.
export function GameMenu({ onClose, roster = [], self = "", ...options }: Props) {
  return (
    <div data-game-menu className="fixed inset-0 z-30 flex items-center justify-center overflow-auto bg-cave-void/80 p-4">
      <div className={`w-full ${roster.length > 0 ? "max-w-4xl" : "max-w-sm"}`}>
        <ShopFrame label="Menu">
          <MenuHeader onClose={onClose} />
          <MenuBody roster={roster} self={self} options={options} />
        </ShopFrame>
      </div>
    </div>
  );
}
