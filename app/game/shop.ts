import { freeSlot } from "@/app/game/forge";
import { STARTING_PUNCH, type Cave } from "@/app/types/cave";
import type { BuyResult, ShopCategory, ShopItem, ShopItemId } from "@/app/types/shop";
import type { Weapon } from "@/app/types/weapon";

// Cada item parte do soco e muda só o que a tabela do Catálogo manda.
function item(id: ShopItemId, category: ShopCategory, changes: Partial<Weapon>): ShopItem {
  return { id, category, weapon: { ...STARTING_PUNCH, ...changes } };
}

export const SHOP_ITEMS: readonly ShopItem[] = [
  item("picareta", "equipamento", {
    name: "Picareta",
    description: "Avança 2 células e tira 10 de vida; quebra a pedra num golpe (muros e portões demoram).",
    price: 6,
    damage: 2,
    structureDamage: 6,
    max_range: 2,
    cooldown: 500,
    playerDamage: 10,
    dash: 2,
  }),
  item("espada", "arma", {
    name: "Espada",
    description: "Avança 2 células e tira 10 de vida do inimigo no caminho.",
    price: 8,
    damage: 1,
    structureDamage: 2,
    max_range: 2,
    impact_radius: 1,
    cooldown: 400,
    playerDamage: 10,
    dash: 2,
  }),
  item("arco", "arma", {
    name: "Arco",
    description: "Uma flecha de 33,4 de dano até 7 células; volta sozinha em 100 ms por 1 de matéria.",
    price: 10,
    weapon_type: "projetil",
    damage: 1,
    max_range: 7,
    projectile_speed: 12,
    cooldown: 300,
    playerDamage: 33.4,
    ammo_capacity: 1,
    ammo_cost: 1,
    reloadMs: 100,
    autoReload: true,
  }),
  item("pistola", "arma", {
    name: "Pistola",
    description: "6 balas de 25 de dano; recarga (R) de 300 ms.",
    price: 14,
    weapon_type: "projetil",
    damage: 2,
    max_range: 8,
    projectile_speed: 30,
    cooldown: 500,
    ammo_capacity: 6,
    ammo_cost: 2,
    playerDamage: 25,
    reloadMs: 300,
  }),
  item("c4", "equipamento", {
    name: "C4",
    description: "Planta com Espaço, detona com F: perto mata, empilhado explode mais; 3 C4 derrubam um muro.",
    price: 20,
    weapon_type: "explosiva",
    damage: 2,
    structureDamage: 100,
    cooldown: 300,
    explosion_enabled: true,
    explosion_radius: 2,
    explosion_damage: 2,
    explosion_shape: "circulo",
    ammo_capacity: 3,
    ammo_cost: 3,
    plantable: true,
  }),
];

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
  const slot = freeSlot(player);
  if (slot === -1) return "no-slot";

  player.points -= weapon.price;
  player.slots[slot] = { weapon, progress: weapon.price, ammo: weapon.ammo_capacity };
  player.selectedSlot = slot;
  player.forges += 1;
  return "bought";
}
