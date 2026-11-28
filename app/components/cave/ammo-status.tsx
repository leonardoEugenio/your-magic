import type { SlotView } from "@/app/types/weapon";

const matter = (points: number | null) => `${points} ${points === 1 ? "ponto" : "pontos"} de matéria`;

// Munição da arma de distância em uso (be08). Vazia, avisa como recarregar.
export function AmmoStatus({ slot }: { slot: SlotView | null }) {
  if (!slot || slot.status !== "pronta" || slot.ammo === null || slot.ammoCapacity === null) return null;
  if (slot.ammo === 0) {
    return (
      <p role="alert" aria-label="Munição" className="text-sm font-semibold text-red-600">
        Sem munição — aperte R ({matter(slot.ammoCost)})
      </p>
    );
  }
  return (
    <p aria-label="Munição" className="text-sm">
      Munição {slot.ammo}/{slot.ammoCapacity} · R recarrega ({matter(slot.ammoCost)})
    </p>
  );
}
