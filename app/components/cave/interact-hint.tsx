import type { PlayerView } from "@/app/types/cave";

// Convite do F perto de uma estrutura da própria casa (sem torreta por perto, que usa o mesmo F):
// a loja, onde se compra, ou o armazém, onde se guardam materiais e munições.
function hintText(view: PlayerView): string | null {
  if (view.shopNear) return "F: abrir a loja";
  if (!view.warehouse?.near) return null;
  return view.plantedCharges ? "Armazém: Tab abre · F detona o C4" : "F ou Tab: abrir o armazém";
}

export function InteractHint({ view }: { view: PlayerView }) {
  const text = view.turretReload ? null : hintText(view);
  if (!text) return null;
  return (
    <p
      role="status"
      data-hud="interact-hint"
      className="pointer-events-none fixed bottom-28 left-1/2 z-20 -translate-x-1/2 rounded-full border-2 border-cave-stone/80 bg-cave-panel/85 px-4 py-1.5 text-sm font-semibold text-cave-gold"
    >
      {text}
    </p>
  );
}
