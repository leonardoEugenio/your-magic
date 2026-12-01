import { freeSlot } from "@/app/game/forge";
import { capHealth } from "@/app/game/armor";
import { freeBackpackSlot } from "@/app/game/inventory";
import { emitSound } from "@/app/game/sound";
import { nearOwnShop } from "@/app/game/shop-counter";
import { STONE_ARMORS } from "@/app/game/armor-catalog";
import { SHOP_ITEMS as WEAPON_ITEMS } from "@/app/game/shop-catalog";
import type { Cave, CavePlayer } from "@/app/types/cave";
import type { AmmoKind } from "@/app/types/resources";
import type { Weapon } from "@/app/types/weapon";
import type { BuyResult, ShopItem, ShopItemId } from "@/app/types/shop";

// O catálogo (preços e atributos de cada item) fica em shop-catalog.ts; as
// armaduras (be37), em armor-catalog.ts.
export const SHOP_ITEMS = [...WEAPON_ITEMS, ...STONE_ARMORS];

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

  // Só se compra perto da loja da própria casa; peça de construção (o armazém) é colocada no mapa, não comprada.
  if (!nearOwnShop(cave, player)) return "far";
  const found = shopItem(itemId);
  const { weapon } = found;
  if (player.points < weapon.price) return "no-matter";
  if (found.build) return permitWarehouse(cave, player);
  if (found.pack) return buyAmmoPack(cave, player, found.pack, weapon.price);
  if (player.industrial < (weapon.industrialPrice ?? 0)) return "no-industrial";
  if (weapon.armor) return buyArmor(cave, player, weapon);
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

// Armazém: comprar só libera colocá-lo (o preço sai ao colocar). Um por time.
function permitWarehouse(cave: Cave, player: CavePlayer): BuyResult {
  if (cave.warehouses[player.team]) return "has-warehouse";
  player.warehousePermit = true;
  return "bought";
}

// Munição: paga os materiais e a munição vai direto para o estoque (não ocupa espaço no inventário).
function buyAmmoPack(cave: Cave, player: CavePlayer, pack: { kind: AmmoKind; amount: number }, price: number): BuyResult {
  player.points -= price;
  player.ammoStock[pack.kind] += pack.amount;
  emitSound(cave, "moeda-compra", player.exact, player.id);
  return "bought";
}

// Armadura (be37): vai direto para o espaço de armadura. Já vestindo outra, a
// antiga vai para a mochila; sem lugar na mochila, a compra é recusada (ASM-243).
function buyArmor(cave: Cave, player: CavePlayer, weapon: Weapon): BuyResult {
  const bag = player.armor ? freeBackpackSlot(player) : -1;
  if (player.armor && bag === -1) return "no-slot";
  player.points -= weapon.price;
  emitSound(cave, "moeda-compra", player.exact, player.id);
  if (player.armor) player.backpack[bag] = player.armor;
  player.armor = { weapon, progress: weapon.price, ammo: 0, durability: weapon.armor?.durability };
  capHealth(player);
  return "bought";
}
