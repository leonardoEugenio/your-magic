// Skins do boneco (só aparência, mesmo catálogo do porte para o Roblox). O jogador escolhe a dele
// na sala; ela vale na partida e não muda nenhuma regra. `aventureiro` é o boneco original do web.

export const SKIN_IDS = ["aventureiro", "explorador", "lorde", "imperador", "dinossauro"] as const;
export type SkinId = (typeof SKIN_IDS)[number];
export const DEFAULT_SKIN: SkinId = "aventureiro";

export const SKIN_NAMES: Record<SkinId, string> = {
  aventureiro: "Aventureiro",
  explorador: "Explorador",
  lorde: "Lorde das Sombras",
  imperador: "Imperador",
  dinossauro: "Dinossauro",
};

export const isSkinId = (value: unknown): value is SkinId => typeof value === "string" && (SKIN_IDS as readonly string[]).includes(value);
