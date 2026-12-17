import { STONE_ARMORS } from "@/app/game/armor-catalog";
import { SHOP_ITEMS } from "@/app/game/shop-catalog";
import type { ShopItemId } from "@/app/types/shop";

// Os números que os balões citam vêm do catálogo da loja, para nunca ficarem velhos.
export const shopWeapon = (id: ShopItemId) => [...SHOP_ITEMS, ...STONE_ARMORS].find((item) => item.id === id)!.weapon;
