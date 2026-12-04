import { STARTING_PUNCH } from "@/app/types/cave";
import type { ShopItem, ShopItemId } from "@/app/types/shop";
import type { ArmorStats } from "@/app/types/weapon";

// Armaduras de pedra da loja (be37): só a absorção e a velocidade mudam; o resto
// fica em 0 e elas não têm durabilidade (não quebram, ASM-244). Armaduras mais
// fortes do futuro entram aqui com outros números.
function stoneArmor(id: ShopItemId, name: string, price: number, stats: Pick<ArmorStats, "look" | "absorption" | "speed">, industrialPrice?: number): ShopItem {
  const slow = stats.speed ? ` e anda ${-stats.speed}% mais devagar` : ", sem perder velocidade";
  return {
    id,
    category: "armadura",
    weapon: {
      ...STARTING_PUNCH,
      name,
      description: `Vai no espaço de armadura (Tab): absorve ${stats.absorption}% de todo dano${slow}. Pedra simples: não quebra.`,
      price,
      ...(industrialPrice && { industrialPrice }),
      armor: { ...stats, extraHealth: 0, knockbackResistance: 0, projectileResistance: 0, explosionResistance: 0 },
    },
  };
}

export const STONE_ARMORS: readonly ShopItem[] = [
  // Balanceamento geral: leve 10 → 35 (5% → 10%), média 20 → 80 (10% → 20%, −2% → −5%), pesada 30 → 140 + 10 industrial
  // (20% → 30%, −5% → −12%): cada uma protege mais e a pesada pesa de verdade.
  stoneArmor("armadura-leve", "Armadura de Pedra Leve", 35, { look: "leve", absorption: 10, speed: 0 }),
  stoneArmor("armadura-media", "Armadura de Pedra Média", 80, { look: "media", absorption: 20, speed: -5 }),
  stoneArmor("armadura-pesada", "Armadura de Pedra Pesada", 140, { look: "pesada", absorption: 30, speed: -12 }, 10),
];
