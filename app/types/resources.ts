import type { WeaponType } from "@/app/types/weapon";

// Recursos do jogo: os materiais (antes "pontos de matéria"), o material industrial e as
// três munições. Cada jogador guarda os dele; o armazém de cada time guarda os da base.

// Munição leve é da pistola, média da shotgun (e da torreta) e pesada da sniper.
export const AMMO_KINDS = ["leve", "media", "pesada"] as const;
export type AmmoKind = (typeof AMMO_KINDS)[number];

export const AMMO_LABEL: Record<AmmoKind, string> = { leve: "Munição leve", media: "Munição média", pesada: "Munição pesada" };

// O que um jogador ou o armazém guarda: o mesmo formato nos dois.
export type Stock = { points: number; industrial: number; ammoStock: Record<AmmoKind, number> };

// Armazém de um time: o estoque e a célula do mapa onde ele fica.
export type Warehouse = Stock & { at: { x: number; y: number } };

// Cada recurso que dá para passar do jogador para o armazém (e de volta).
export const RESOURCE_IDS = ["materiais", "industrial", "municao-leve", "municao-media", "municao-pesada"] as const;
export type ResourceId = (typeof RESOURCE_IDS)[number];

export const RESOURCE_LABEL: Record<ResourceId, string> = {
  materiais: "Materiais",
  industrial: "Material industrial",
  "municao-leve": AMMO_LABEL.leve,
  "municao-media": AMMO_LABEL.media,
  "municao-pesada": AMMO_LABEL.pesada,
};

// Quanto passar de uma vez: um, a metade (arredondada para cima) ou tudo.
export const TRANSFER_AMOUNTS = ["one", "half", "all"] as const;
export type TransferAmount = (typeof TRANSFER_AMOUNTS)[number];

// "deposit": do jogador para o armazém · "withdraw": do armazém para o jogador.
export const TRANSFER_DIRECTIONS = ["deposit", "withdraw"] as const;
export type TransferDirection = (typeof TRANSFER_DIRECTIONS)[number];

export const emptyAmmo = (): Record<AmmoKind, number> => ({ leve: 0, media: 0, pesada: 0 });

// O que a tela recebe do armazém do próprio time: o estoque e se o jogador está perto para abrir.
// `at`: célula do mapa do armazém (be44: o balão de ajuda fica em cima dele).
export type WarehouseView = Stock & { near: boolean; at: { x: number; y: number } };

// Item solto no chão (tecla G): quem passar por cima pega.
export type VisibleGroundItem = { id: number; x: number; y: number; name: string; weaponType: WeaponType };
