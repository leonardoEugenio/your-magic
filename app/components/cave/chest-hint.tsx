import type { PlayerView } from "@/app/types/cave";

// Perto do baú da base (e sem torreta por perto, que usa o mesmo F): o convite para abri-lo.
export function ChestHint({ view }: { view: PlayerView }) {
  if (!view.chest?.near || view.turretReload) return null;
  return (
    <p
      role="status"
      data-hud="chest-hint"
      className="pointer-events-none fixed bottom-28 left-1/2 z-20 -translate-x-1/2 rounded-full border-2 border-cave-stone/80 bg-cave-panel/85 px-4 py-1.5 text-sm font-semibold text-cave-gold"
    >
      {view.plantedCharges ? "Baú da base: Tab abre · F detona o C4" : "F ou Tab: abrir o baú da base"}
    </p>
  );
}
