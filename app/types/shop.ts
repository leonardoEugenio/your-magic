import type { AmmoKind } from "@/app/types/resources";
import type { BuildableType } from "@/app/types/structure";
import type { Weapon } from "@/app/types/weapon";

// Itens da loja (be14): preço e atributos ficam no catálogo do servidor
// (app/game/shop.ts) e o cliente só manda o id.
export const SHOP_ITEM_IDS = ["picareta", "binoculo", "espada", "machado", "arco", "pistola", "shotgun", "sniper", "c4", "bateria", "armadura-leve", "armadura-media", "armadura-pesada", "municao-leve", "municao-media", "municao-pesada", "armazem", "pocao-vida-pequena", "pocao-vida-media", "pocao-vida-grande"] as const;
export type ShopItemId = (typeof SHOP_ITEM_IDS)[number];

// Categorias da loja, na ordem das abas (a aba "Todos" mostra tudo).
export const SHOP_CATEGORIES = ["ferramenta", "arma", "municao", "armadura", "pocao", "explosivo", "mundo"] as const;
export type ShopCategory = (typeof SHOP_CATEGORIES)[number];

// `weapon.price` é o preço em materiais. Pacote de munição (`pack`): não ocupa espaço, a munição
// vai direto para o estoque do jogador (o `weapon` só dá nome, descrição e preço).
// Peça de construção (`build`, o armazém): "comprar" só libera colocá-la no mapa (a loja fecha e o jogador a
// põe onde quiser); o servidor cobra o preço ao colocar.
export type ShopItem = { id: ShopItemId; category: ShopCategory; weapon: Weapon; pack?: { kind: AmmoKind; amount: number }; build?: BuildableType };

// "bought": item pronto na barra · "no-matter": saldo menor que o preço ·
// "no-slot": barra cheia · "unknown-player": jogador fora da caverna.
// "no-industrial": falta material industrial (a bateria custa também).
// "far": longe da loja da própria casa · "has-warehouse": o time já tem armazém.
export type BuyResult = "bought" | "no-matter" | "no-industrial" | "no-slot" | "far" | "has-warehouse" | "unknown-player";

// be45: "sold": o espaço ficou vazio e voltou metade do preço · "far": longe da loja da própria casa ·
// "not-sellable": arma criada pela IA (não veio da loja) · "empty": espaço vazio ou que não existe.
export type SellResult = "sold" | "far" | "not-sellable" | "empty";
