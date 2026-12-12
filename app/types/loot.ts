import { z } from "zod";

// be56: quanto se perde ao morrer. Quem cria a sala escolhe, e vale a sala inteira (app/game/grave.ts).
// "completo": todos os itens; "parcial": `percent`% dos itens (1 a 100), sorteados; "sem-saque": nada.
// `loseMaterials`: os materiais e o material industrial também se perdem (metade no completo,
// `percent`% no parcial).
export const lootRuleSchema = z.discriminatedUnion("mode", [
  z.object({ mode: z.literal("completo"), loseMaterials: z.boolean() }),
  z.object({ mode: z.literal("parcial"), percent: z.number().int().min(1).max(100), loseMaterials: z.boolean() }),
  z.object({ mode: z.literal("sem-saque") }),
]);

export type LootRule = z.infer<typeof lootRuleSchema>;

export const DEFAULT_LOOT_RULE: LootRule = { mode: "completo", loseMaterials: true };
