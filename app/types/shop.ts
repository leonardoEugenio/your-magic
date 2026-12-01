import type { Weapon } from "@/app/types/weapon";

// Itens da loja (be14): preço e atributos ficam no catálogo do servidor
// (app/game/shop.ts) e o cliente só manda o id.
export const SHOP_ITEM_IDS = ["picareta", "binoculo", "espada", "machado", "arco", "pistola", "shotgun", "sniper", "c4", "bateria", "torreta", "armadura-leve", "armadura-media", "armadura-pesada"] as const;
export type ShopItemId = (typeof SHOP_ITEM_IDS)[number];

// Categorias da loja, na ordem das abas (a aba "Todos" mostra tudo).
export const SHOP_CATEGORIES = ["ferramenta", "arma", "armadura", "explosivo", "mundo"] as const;
export type ShopCategory = (typeof SHOP_CATEGORIES)[number];

// `weapon.price` é o preço em pontos de matéria.
export type ShopItem = { id: ShopItemId; category: ShopCategory; weapon: Weapon };

// "bought": item pronto na barra · "no-matter": saldo menor que o preço ·
// "no-slot": barra cheia · "unknown-player": jogador fora da caverna.
// "no-industrial": falta material industrial (a bateria custa também).
export type BuyResult = "bought" | "no-matter" | "no-industrial" | "no-slot" | "unknown-player";
