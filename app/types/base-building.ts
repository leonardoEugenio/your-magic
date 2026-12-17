import type { Team } from "@/app/types/room";

// Construções da base que se consertam (regras e preços em app/game/base-buildings.ts).
export type BaseBuildingId = "armazem" | "estacao_cura";

export type RepairMaterials = { materiais: number; industrial: number };

// Estação de cura de um time (app/game/healing-station.ts): a célula do mapa e se já foi consertada.
export type HealingStation = { team: Team; at: { x: number; y: number }; built: boolean };

// A estação como a tela a recebe (x e y em coordenadas da view).
export type VisibleStation = { x: number; y: number; team: Team; built: boolean };
