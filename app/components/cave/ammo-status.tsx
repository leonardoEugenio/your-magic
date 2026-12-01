import type { SlotView } from "@/app/types/weapon";

const matter = (points: number | null) => `${points} ${points === 1 ? "material" : "materiais"}`;
// Custo da recarga: materiais (arco e C4, be32: com material industrial); as outras armas gastam munição.
function cost(slot: SlotView): string {
  if (slot.ammoType) return `munição ${slot.ammoType}`;
  return slot.ammoIndustrialCost ? `${matter(slot.ammoCost)} + ${slot.ammoIndustrialCost} de material industrial` : matter(slot.ammoCost);
}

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
