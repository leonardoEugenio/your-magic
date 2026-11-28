import type { Team } from "@/app/types/room";

// Construções (fase A): peças de 1 célula que o time põe na área da própria
// base. Cada tipo tem uma chave de arte própria. Hoje o desenho é genérico, e
// depois cada chave ganha a sua textura, sem mexer nas regras.

export const STRUCTURE_TYPES = ["muro", "portao"] as const;
export type StructureType = (typeof STRUCTURE_TYPES)[number];

export type StructureInfo = {
  name: string;
  // Matéria cobrada ao construir; desmontar devolve metade (para baixo).
  cost: number;
  health: number;
  // Portão: o próprio time passa, o inimigo não.
  teamPasses: boolean;
  art: string;
};

export const STRUCTURES: Record<StructureType, StructureInfo> = {
  muro: { name: "Muro", cost: 2, health: 6, teamPasses: false, art: "structure/muro" },
  portao: { name: "Portão", cost: 4, health: 8, teamPasses: true, art: "structure/portao" },
};

// Raio (em células) em volta da própria bandeira onde o time pode construir.
export const BASE_BUILD_RADIUS = 12;
// Até onde o jogador alcança para construir ou desmontar, do centro dele.
export const BUILD_REACH = 4;

export type Structure = { type: StructureType; team: Team; health: number; ownerId: string };

// O que a tela recebe de cada construção à vista (coordenadas da view).
export type VisibleStructure = { x: number; y: number; type: StructureType; team: Team; health: number };
