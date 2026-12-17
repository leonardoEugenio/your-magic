"use client";

import type { ReactNode } from "react";
import { ItemIcon } from "@/app/components/cave/item-icon";
import { ShopFrame } from "@/app/components/cave/shop-frame";
import { RosterTable } from "@/app/components/cave/roster-table";
import type { RosterEntry } from "@/app/types/cave";
import { SHEETS, type Sheet } from "@/app/lib/sprites";

type Props = {
  // "Cheats" só aparece fora de produção (a página decide).
  showCheats: boolean;
  // Quantos cheats estão ligados (aparece na plaquinha do botão).
  cheatsOn?: number;
  onCheats: () => void;
  onSwitchTeam: () => void;
  onLeave: () => void;
  onClose: () => void;
  // Tabela da sala (AC-448) e o nome de quem olha (a linha destacada).
  roster?: RosterEntry[];
  self?: string;
};

type Emblem = { frame: string; sheet: Sheet };

// Cores dos botões do menu (be53, AC-510): as das categorias da loja; "Sair da sala" avermelhado.
const NORMAL = "border-cave-stone-dark bg-cave-void/85 text-violet-200 hover:border-cave-stone hover:text-white";
const DANGER = "border-red-950 bg-red-950/70 text-red-100 hover:border-red-700 hover:text-white";

// Botão do menu no estilo das categorias da loja: emblema à esquerda, nome em maiúsculas e, se houver,
// a plaquinha com um número à direita. Clareia por cima, afunda ao apertar e apaga desativado (AC-106).
function MenuButton({ children, emblem, badge, danger = false, onClick }: { children: ReactNode; emblem: Emblem; badge?: number; danger?: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex w-full items-center gap-2 border-4 px-2 py-1 text-left hover:brightness-125 active:translate-y-0.5 active:brightness-75 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:brightness-100 ${danger ? DANGER : NORMAL}`}
    >
      <ItemIcon frame={emblem.frame} sheet={emblem.sheet} className="h-10 w-10 shrink-0" />
      <span className="min-w-0 flex-1 text-[0.8rem] font-bold uppercase leading-tight">{children}</span>
      {badge !== undefined && <span className="shrink-0 bg-violet-900 px-1.5 text-xs font-bold text-cave-gold">{badge}</span>}
    </button>
  );
}

// Topo do menu igual ao da loja (AC-509): faixa escura, o título em branco e o botão de fechar quadrado.
function MenuHeader({ onClose }: { onClose: () => void }) {
  return (
    <header className="flex items-center gap-3 bg-cave-void/80 px-3 py-2">
      <h2 className="text-2xl font-extrabold uppercase tracking-widest text-white">Menu</h2>
      <button
        type="button"
        aria-label="Fechar o menu"
        title="Fechar (Esc)"
        onClick={onClose}
        className="ml-auto grid h-10 w-10 place-items-center border-4 border-cave-stone bg-cave-panel shadow-[inset_0_-3px_0_rgba(0,0,0,0.4)] hover:border-red-400 hover:bg-red-900/70 active:translate-y-0.5"
      >
        <ItemIcon sheet={SHEETS.hudTopo} frame="fechar" className="h-6 w-6" />
      </button>
    </header>
  );
}

// Os botões do menu, um embaixo do outro, como a coluna de categorias da loja (AC-510).
function MenuOptions({ showCheats, cheatsOn = 0, onCheats, onSwitchTeam, onLeave }: Omit<Props, "onClose" | "roster" | "self">) {
  return (
    <nav aria-label="Opções da sala" className="flex w-full shrink-0 flex-col gap-2 md:w-56">
      {showCheats && (
        <MenuButton onClick={onCheats} emblem={{ frame: "pocoes", sheet: SHEETS.categorias }} badge={cheatsOn > 0 ? cheatsOn : undefined}>
          Cheats
        </MenuButton>
      )}
      <MenuButton onClick={onSwitchTeam} emblem={{ frame: "mundo", sheet: SHEETS.categorias }}>
        Trocar de time
      </MenuButton>
      <MenuButton onClick={onLeave} emblem={{ frame: "fechar", sheet: SHEETS.hudTopo }} danger>
        Sair da sala
      </MenuButton>
    </nav>
  );
}

// Os botões e, ao lado (embaixo em tela estreita), a tabela da sala num painel escuro com borda de pedra,
// como a grade de itens da loja (AC-511); rola de lado se não couber.
function MenuBody({ roster, self, options }: { roster: RosterEntry[]; self: string; options: Omit<Props, "onClose" | "roster" | "self"> }) {
  return (
    <div className="flex flex-col gap-3 md:flex-row md:items-stretch">
      <MenuOptions {...options} />
      {roster.length > 0 && (
        <div data-menu-panel className="pixel-scroll min-h-40 min-w-0 flex-1 overflow-x-auto border-4 border-cave-stone-dark bg-cave-void/80 p-2">
          <RosterTable roster={roster} self={self} />
        </div>
      )}
    </div>
  );
}

// Menu do jogo (Esc ou o ícone do topo), na moldura e no visual da loja (be53). Cada botão fecha o
// menu e faz o que diz, e quem abre as outras janelas é a página. A tabela da sala fica ao lado dos
// botões, ou embaixo deles em tela estreita.
export function GameMenu({ onClose, roster = [], self = "", ...options }: Props) {
  return (
    <div data-game-menu className="fixed inset-0 z-30 flex items-center justify-center overflow-auto bg-cave-void/90 p-3 sm:p-6">
      <div className={`w-full ${roster.length > 0 ? "max-w-4xl" : "max-w-sm"}`}>
        <ShopFrame label="Menu">
          <MenuHeader onClose={onClose} />
          <MenuBody roster={roster} self={self} options={options} />
        </ShopFrame>
      </div>
    </div>
  );
}
