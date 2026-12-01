import type { SlotView } from "@/app/types/weapon";

const matter = (points: number | null) => `${points} ${points === 1 ? "ponto" : "pontos"} de matéria`;
// Custo da recarga: matéria e, no C4 (be32), material industrial.
const cost = (slot: SlotView) =>
  slot.ammoIndustrialCost ? `${matter(slot.ammoCost)} + ${slot.ammoIndustrialCost} de material industrial` : matter(slot.ammoCost);

// Munição da arma de distância em uso (be08). Vazia, avisa como recarregar.
export function AmmoStatus({ slot }: { slot: SlotView | null }) {
  if (!slot || slot.status !== "pronta" || slot.ammo === null || slot.ammoCapacity === null) return null;
  if (slot.ammo === 0) {
    return (
      <p role="alert" aria-label="Munição" className="text-sm font-semibold text-red-600">
        Sem munição — aperte R ({cost(slot)})
      </p>
    );
  }
  return (
    <p aria-label="Munição" className="text-sm">
      Munição {slot.ammo}/{slot.ammoCapacity} · R recarrega ({cost(slot)})
    </p>
  );
}

// Saldo de material industrial (be19), ao lado dos pontos de matéria.
export function IndustrialStatus({ industrial }: { industrial: number }) {
  return (
    <p
      aria-label="Material industrial"
      data-hud="industrial"
      className="pointer-events-none fixed right-3 top-16 z-20 rounded-full border-2 border-cave-stone/80 bg-cave-panel/80 px-3 py-1 text-sm text-[#e9d5ff]"
    >
      <strong className="font-bold text-cave-gold">{industrial}</strong> de material industrial
    </p>
  );
}
