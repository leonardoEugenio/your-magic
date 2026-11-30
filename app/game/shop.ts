import { freeSlot } from "@/app/game/forge";
import { STARTING_PUNCH, type Cave } from "@/app/types/cave";
import type { BuyResult, ShopCategory, ShopItem, ShopItemId } from "@/app/types/shop";
import type { Weapon } from "@/app/types/weapon";

// Cada item parte do soco e muda só o que a tabela do Catálogo manda.
function item(id: ShopItemId, category: ShopCategory, changes: Partial<Weapon>): ShopItem {
  return { id, category, weapon: { ...STARTING_PUNCH, ...changes } };
}

export const SHOP_ITEMS: readonly ShopItem[] = [
  item("picareta", "ferramenta", {
    name: "Picareta",
    description: "Quebra a parede da frente num golpe, com o dobro da força do soco; tira 15 de quem ela bate (muros e portões demoram).",
    price: 6,
    // be21: o dobro do soco (a parede roxa cai num golpe), no mesmo intervalo dele em bloco.
    damage: 2,
    structureDamage: 6,
    max_range: 1,
    // be21: 500 → 300 ms; o soco em bloco espera 600 ms.
    cooldown: 300,
    playerDamage: 15,
    // be21: um bloco por golpe, como o soco (antes 2×2).
    digArea: { width: 1, depth: 1 },
    matterCap: 1,
  }),
  item("espada", "arma", {
    name: "Espada",
    description: "Clique esquerdo: golpe de 10 de vida em quem estiver a até 1,5 bloco. Clique direito: dash de 3 células (espera de 3 s) que tira 10 de vida de quem estiver numa faixa de 3 pelo caminho todo, atravessa até 3 inimigos, empurrando cada um 3 células.",
    price: 8,
    damage: 1,
    structureDamage: 2,
    // Golpe normal: um bloco e meio (o dash tem o alcance dele).
    max_range: 1.5,
    impact_radius: 0,
    cooldown: 400,
    playerDamage: 10,
    // be22: dash com duração que fere o caminho todo.
    // 3 células na mesma velocidade de antes (5 em 180 ms): 108 ms; espera de 3 s entre dashes.
    dash: 3,
    dashMs: 108,
    dashCooldown: 3000,
    dashWidth: 3,
    dashKnockback: 3,
    dashPierce: 3,
    dashEffect: "raio",
  }),
  item("arco", "arma", {
    name: "Arco",
    description: "Uma flecha de 33,4 de dano até 7 células; volta sozinha em 600 ms por 1 de matéria.",
    price: 10,
    weapon_type: "projetil",
    damage: 1,
    max_range: 7,
    // be22: mais lenta e mais larga, para dar para ver e acertar.
    projectile_speed: 8,
    projectileWidth: 0.5,
    // be22: atirava rápido demais; 600 ms entre flechas, e ela volta junto.
    cooldown: 600,
    playerDamage: 33.4,
    ammo_capacity: 1,
    ammo_cost: 1,
    reloadMs: 600,
    autoReload: true,
  }),
  item("pistola", "arma", {
    name: "Pistola",
    description: "6 balas de 25 de dano, uma a cada 450 ms (segure o mouse); recarga (R) de 600 ms.",
    price: 14,
    weapon_type: "projetil",
    damage: 2,
    max_range: 8,
    // be22: 30 → 14 células/s, com largura de bala.
    projectile_speed: 14,
    projectileWidth: 0.35,
    // be22: 150 → 450 ms entre balas (atirava rápido demais).
    cooldown: 450,
    ammo_capacity: 6,
    ammo_cost: 2,
    playerDamage: 25,
    reloadMs: 600,
  }),
  item("bateria", "mundo", {
    name: "Bateria",
    description: "Encaixada na mineradora, liga ela por 5 minutos (1 minério industrial a cada 5 s). Não dá para tirar de volta.",
    price: 50,
    industrialPrice: 10,
    battery: true,
    ammo_capacity: 1,
    cooldown: 500,
  }),
  item("c4", "explosivo", {
    name: "C4",
    description: "Planta com Espaço, detona com F: perto mata, empilhado explode mais, empurra quem sobra; 2 C4 derrubam um muro ou a porta, 3 a parede da casa.",
    // be32: 20 de matéria + 5 de material industrial, na loja e na recarga.
    price: 20,
    industrialPrice: 5,
    weapon_type: "explosiva",
    damage: 2,
    structureDamage: 100,
    cooldown: 300,
    explosion_enabled: true,
    explosion_radius: 2,
    explosion_damage: 2,
    explosion_shape: "circulo",
    ammo_capacity: 3,
    ammo_cost: 20,
    ammoIndustrialCost: 5,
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
