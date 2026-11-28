import type { Weapon } from "@/app/types/weapon";

// Itens da loja (be14). O catálogo com preço e atributos fica em app/game/shop.ts;
// o cliente só manda o id e o servidor decide o resto.
export const SHOP_ITEM_IDS = ["picareta", "espada", "arco", "pistola", "c4"] as const;
export type ShopItemId = (typeof SHOP_ITEM_IDS)[number];

export type ShopCategory = "arma" | "equipamento";

// `weapon.price` é o preço em pontos de matéria.
export type ShopItem = { id: ShopItemId; category: ShopCategory; weapon: Weapon };

// "bought": item pronto na barra · "no-matter": saldo menor que o preço ·
// "no-slot": barra cheia · "unknown-player": jogador fora da caverna.
export type BuyResult = "bought" | "no-matter" | "no-slot" | "unknown-player";
