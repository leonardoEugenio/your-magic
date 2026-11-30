import { freeSlot } from "@/app/game/forge";
import { SHOP_ITEMS } from "@/app/game/shop-catalog";
import type { Cave } from "@/app/types/cave";
import type { BuyResult, ShopItem, ShopItemId } from "@/app/types/shop";

// O catálogo (preços e atributos de cada item) fica em shop-catalog.ts.
export { SHOP_ITEMS };

export function shopItem(id: ShopItemId): ShopItem {
  const found = SHOP_ITEMS.find((candidate) => candidate.id === id);
  if (!found) throw new Error(`Item da loja desconhecido: ${id}`);
  return found;
}

// Compra com saldo inteiro: o item entra pronto e carregado no primeiro espaço
// livre, vai para a mão e conta como arma criada (brilho roxo).
export function buyItem(cave: Cave, playerId: string, itemId: ShopItemId): BuyResult {
  const player = cave.players.get(playerId);
  if (!player) return "unknown-player";

  const { weapon } = shopItem(itemId);
  if (player.points < weapon.price) return "no-matter";
  if (player.industrial < (weapon.industrialPrice ?? 0)) return "no-industrial";
  const slot = freeSlot(player);
  if (slot === -1) return "no-slot";

  player.points -= weapon.price;
  player.industrial -= weapon.industrialPrice ?? 0;
  player.slots[slot] = { weapon, progress: weapon.price, ammo: weapon.ammo_capacity };
  player.selectedSlot = slot;
  player.forges += 1;
  return "bought";
}
