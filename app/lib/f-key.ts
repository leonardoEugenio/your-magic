import type { PlayerView } from "@/app/types/cave";

// Tecla F (be40, ASM-286): com o convite de cura, cura o aliado. Sem ele, o que já fazia: perto da
// torreta vai para o servidor (recarrega); senão, perto da loja, abre a loja; senão, perto do armazém
// sem C4 plantado, abre o armazém; senão vai para o servidor (detona o C4).
// be61: perto de uma construção quebrada da casa (armazém ou estação de cura), F conserta (servidor).
// be54: com o painel da lápide disponível (saque feito e ainda perto), F abre o inventário ("grave").
// Saqueando ("none"), o F não faz nada (nem detona o C4) até os 3 s acabarem.
export type FKeyAction = "heal" | "shop" | "warehouse" | "grave" | "none" | "server";

export function fKeyAction(view: PlayerView | null): FKeyAction {
  if (view?.healHint) return "heal";
  // be44: torreta, bandeira inimiga e encaixe da mineradora ao alcance: quem resolve é o servidor (AC-455).
  if (!view || view.turretReload || view.flagPickup || view.batteryDock) return "server";
  // be54: perto da lápide, F começa o saque (servidor); já saqueada e perto, abre o painel dela no inventário.
  if (view.lootHint) return view.lootHint.remainingMs === undefined ? "server" : "none";
  if (view.gravePanel) return "grave";
  if (view.repairHint) return "server";
  if (view.shopNear) return "shop";
  if (view.warehouse?.near && !view.plantedCharges) return "warehouse";
  return "server";
}
