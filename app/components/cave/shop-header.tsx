import { MatterIcon } from "./hud-icons";

type Props = { points: number; industrial: number; onClose: () => void };

// Topo da loja: título, os dois saldos e o botão de fechar.
export function ShopHeader({ points, industrial, onClose }: Props) {
  return (
    <header className="flex flex-wrap items-center gap-3 bg-cave-void/80 px-3 py-2">
      <h2 className="text-2xl font-extrabold uppercase tracking-widest text-white">Loja</h2>
      <p className="flex items-center gap-2 text-sm">
        <MatterIcon className="h-5 w-5" />
        Matéria: <strong className="text-cave-gold">{points}</strong>
      </p>
      <p className="text-sm">
        Industrial: <strong className="text-cyan-300">{industrial}</strong>
      </p>
      <button
        type="button"
        aria-label="Fechar a loja"
        onClick={onClose}
        className="ml-auto border-2 border-cave-stone bg-cave-panel px-3 py-1 font-bold text-white hover:brightness-125 active:translate-y-px"
      >
        Fechar
      </button>
    </header>
  );
}
