import type { PlayerView } from "@/app/types/cave";
import { emptyAmmo, type AmmoKind, type ResourceId } from "@/app/types/resources";

// Quanto o jogador tem de cada recurso, e quanto o armazém do time dele guarda, pela view.
export function playerStockOf(view: PlayerView, resource: ResourceId): number {
  if (resource === "materiais") return view.points;
  if (resource === "industrial") return view.industrial ?? 0;
  const ammo = view.ammoStock ?? emptyAmmo();
  if (resource === "municao-leve") return ammo.leve;
  return resource === "municao-media" ? ammo.media : ammo.pesada;
}

export function warehouseStockOf(view: PlayerView, resource: ResourceId): number {
  const warehouse = view.warehouse;
  if (!warehouse) return 0;
  if (resource === "materiais") return warehouse.points;
  if (resource === "industrial") return warehouse.industrial;
  if (resource === "municao-leve") return warehouse.ammoStock.leve;
  return resource === "municao-media" ? warehouse.ammoStock.media : warehouse.ammoStock.pesada;
}

// Munição que o jogador leva do tipo que a arma da mão gasta (null quando ela não gasta: soco, arco, C4).
export function reserveOf(view: PlayerView): { kind: AmmoKind; amount: number } | null {
  const kind = view.slotDetails[view.selectedSlot]?.ammoType;
  return kind ? { kind, amount: view.ammoStock?.[kind] ?? 0 } : null;
}
