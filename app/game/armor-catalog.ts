import { STARTING_PUNCH } from "@/app/types/cave";
import type { ShopItem, ShopItemId } from "@/app/types/shop";
import type { ArmorStats } from "@/app/types/weapon";

// Armaduras de pedra da loja (be37): só a absorção e a velocidade mudam; o resto
// fica em 0 e elas não têm durabilidade (não quebram, ASM-244). Armaduras mais
// fortes do futuro entram aqui com outros números.
function stoneArmor(id: ShopItemId, name: string, price: number, stats: Pick<ArmorStats, "look" | "absorption" | "speed">): ShopItem {
  const slow = stats.speed ? ` e anda ${-stats.speed}% mais devagar` : ", sem perder velocidade";
  return {
    id,
    category: "armadura",
    weapon: {
      ...STARTING_PUNCH,
      name,
      description: `Vai no espaço de armadura (Tab): absorve ${stats.absorption}% de todo dano${slow}. Pedra simples: não quebra.`,
      price,
      armor: { ...stats, extraHealth: 0, knockbackResistance: 0, projectileResistance: 0, explosionResistance: 0 },
    },
  };
}

export const STONE_ARMORS: readonly ShopItem[] = [
  stoneArmor("armadura-leve", "Armadura de Pedra Leve", 10, { look: "leve", absorption: 5, speed: 0 }),
  stoneArmor("armadura-media", "Armadura de Pedra Média", 20, { look: "media", absorption: 10, speed: -2 }),
  stoneArmor("armadura-pesada", "Armadura de Pedra Pesada", 30, { look: "pesada", absorption: 20, speed: -5 }),
];
