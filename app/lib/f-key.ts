import type { PlayerView } from "@/app/types/cave";

// Tecla F (be40, ASM-286): com o convite de cura, cura o aliado. Sem ele, o que já fazia: perto da
// torreta vai para o servidor (recarrega); senão, perto da loja, abre a loja; senão, perto do armazém
// sem C4 plantado, abre o armazém; senão vai para o servidor (detona o C4).
export type FKeyAction = "heal" | "shop" | "warehouse" | "server";

export function fKeyAction(view: PlayerView | null): FKeyAction {
  if (view?.healHint) return "heal";
  // be44: torreta, bandeira inimiga e encaixe da mineradora ao alcance: quem resolve é o servidor (AC-455).
  if (!view || view.turretReload || view.flagPickup || view.batteryDock) return "server";
  if (view.shopNear) return "shop";
  if (view.warehouse?.near && !view.plantedCharges) return "warehouse";
  return "server";
}
