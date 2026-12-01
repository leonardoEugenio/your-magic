"use client";

import { ItemIcon } from "@/app/components/cave/item-icon";

type Props = {
  // Quadro da folha de itens (mochila, loja), o nome e a tecla que abre.
  frame: string;
  label: string;
  hotkey: string;
  onOpen: () => void;
  // Atributo para achar o botão (o item comprado voa até a mochila).
  data?: Record<string, string>;
  // Aviso em vermelho na tecla (mochila cheia).
  warn?: boolean;
};

// Atalho solto ao lado da barra (sem a moldura dos espaços, para não parecer parte
// dela): o desenho e, embaixo, a tecla num "botão de teclado" e o nome bem pequeno.
export function HudShortcut({ frame, label, hotkey, onOpen, data, warn = false }: Props) {
  return (
    <button
      type="button"
      {...data}
      aria-label={`${label} (${hotkey})`}
      title={warn ? `${label} cheia` : `${label} (${hotkey})`}
      onClick={onOpen}
      className="group flex shrink-0 flex-col items-center gap-0.5 px-0.5 transition-transform hover:-translate-y-0.5 active:translate-y-px"
    >
      <ItemIcon frame={frame} className="h-9 w-9 drop-shadow-[0_2px_0_rgba(0,0,0,0.6)] group-hover:brightness-125" />
      <span className="flex items-center gap-1 text-[10px] leading-none text-[#c4b5fd]">
        <kbd className={`rounded-sm border-b-2 px-1 py-px font-mono font-extrabold ${warn ? "border-red-900 bg-red-500 text-white" : "border-[#0e0914] bg-[#3b2a4f] text-white"}`}>{hotkey}</kbd>
        <span className="hidden sm:inline">{label}</span>
      </span>
    </button>
  );
}
