import { freeSlot } from "@/app/game/forge";
import { freeBackpackSlot } from "@/app/game/inventory";
import { emitSound } from "@/app/game/sound";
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
  // Barra cheia: o item entra na mochila (primeiro espaço vazio), sem ir para a mão.
  const slot = freeSlot(player);
  const bag = slot === -1 ? freeBackpackSlot(player) : -1;
  if (slot === -1 && bag === -1) return "no-slot";

  player.points -= weapon.price;
  player.industrial -= weapon.industrialPrice ?? 0;
  emitSound(cave, "moeda-compra", player.exact, player.id); // be35: ka-ching só para quem comprou (mão ou mochila)
  const bought = { weapon, progress: weapon.price, ammo: weapon.ammo_capacity };
  if (bag !== -1) {
    player.backpack[bag] = bought;
    return "bought";
  }
  player.slots[slot] = bought;
  player.selectedSlot = slot;
  player.forges += 1;
  return "bought";
}
