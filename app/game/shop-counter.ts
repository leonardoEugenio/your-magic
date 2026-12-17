import type { Cave, CavePlayer } from "@/app/types/cave";
import { warehouseDistance } from "@/app/game/warehouse";

// A loja da casa: já nasce no cômodo de cada time e é a única onde se compra (tecla F perto dela).
// Só o time da casa a usa, e só quem está vivo e no chão.

// Até onde o jogador alcança a loja, do centro do boneco ao centro dela.
export const SHOP_REACH = 2.5;

// Distância do jogador à loja da própria casa, se ele estiver ao alcance (senão, null).
export function shopDistance(cave: Cave, player: CavePlayer): number | null {
  if (player.dead || player.floor !== 0) return null;
  const house = cave.houses.find((candidate) => candidate.team === player.team);
  if (!house) return null;
  const distance = Math.hypot(house.shop.x - player.exact.x, house.shop.y - player.exact.y);
  return distance <= SHOP_REACH ? distance : null;
}

// Pode comprar agora? Perto da loja da própria casa.
export const nearOwnShop = (cave: Cave, player: CavePlayer): boolean => shopDistance(cave, player) !== null;

// F abre a loja? Perto dela e, havendo armazém também ao alcance, quando ela é a mais próxima.
export function shopIsNearest(cave: Cave, player: CavePlayer): boolean {
  const shop = shopDistance(cave, player);
  if (shop === null) return false;
  const warehouse = warehouseDistance(cave, player);
  return warehouse === null || shop <= warehouse;
}
