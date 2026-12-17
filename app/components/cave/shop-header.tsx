import { ItemIcon } from "@/app/components/cave/item-icon";
import { CloseIcon } from "./hud-icons";

type Props = { points: number; industrial: number; canBuy: boolean; onClose: () => void };

// Topo da loja: título, os dois saldos e o botão de fechar.
export function ShopHeader({ points, industrial, canBuy, onClose }: Props) {
  return (
    <header className="flex flex-wrap items-center gap-3 bg-cave-void/80 px-3 py-2">
      <h2 className="text-2xl font-extrabold uppercase tracking-widest text-white">Loja</h2>
      <p className="flex items-center gap-2 text-sm">
        <ItemIcon frame="material" className="h-5 w-5" />
        Materiais: <strong className="text-cave-gold">{points}</strong>
      </p>
      <p className="flex items-center gap-2 text-sm">
        <ItemIcon frame="industrial" className="h-5 w-5" />
        Industrial: <strong className="text-cyan-300">{industrial}</strong>
      </p>
      {!canBuy && <p className="text-xs text-amber-300">Só consulta: vá até a loja da sua casa para comprar.</p>}
      <button
        type="button"
        aria-label="Fechar a loja"
        title="Fechar (Esc)"
        onClick={onClose}
        className="ml-auto grid h-10 w-10 place-items-center border-4 border-cave-stone bg-cave-panel shadow-[inset_0_-3px_0_rgba(0,0,0,0.4)] hover:border-red-400 hover:bg-red-900/70 active:translate-y-0.5"
      >
        <CloseIcon className="h-4 w-4" />
      </button>
    </header>
  );
}
