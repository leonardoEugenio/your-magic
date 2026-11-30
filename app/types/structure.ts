import type { Team } from "@/app/types/room";

// Construções (fase A): peças de 1 célula que o time põe na área da própria
// base. Cada tipo tem uma chave de arte própria. Hoje o desenho é genérico, e
// depois cada chave ganha a sua textura, sem mexer nas regras.

export const STRUCTURE_TYPES = ["muro", "portao", "parede_casa", "porta", "escada"] as const;
export type StructureType = (typeof STRUCTURE_TYPES)[number];
// O que o jogador pode construir (as peças da casa já vêm prontas).
export const BUILDABLE_TYPES = ["muro", "portao"] as const satisfies readonly StructureType[];
export type BuildableType = (typeof BUILDABLE_TYPES)[number];

// Quem atravessa a peça: ninguém, só o próprio time (portas) ou todos (escada).
export type Passable = "none" | "team" | "all";

// Vida das construções contada em C4 (be32): o C4 colado tira 100 de cada vez
// (app/game/charge.ts) e cabem 2 por célula (be31). Muro, portão e porta (200)
// caem com 2 C4 juntos; a parede da casa e a escada (300), com 3.
// O soco tira 0,5 por golpe e a picareta 6.
export type StructureInfo = {
  name: string;
  // Matéria cobrada ao construir; desmontar devolve metade (para baixo).
  cost: number;
  health: number;
  passable: Passable;
  // Bloqueia a visão (muros e portas sim; escada não).
  blocksSight: boolean;
  art: string;
};

export const STRUCTURES: Record<StructureType, StructureInfo> = {
  muro: { name: "Muro", cost: 2, health: 200, passable: "none", blocksSight: true, art: "structure/muro" },
  portao: { name: "Portão", cost: 4, health: 200, passable: "team", blocksSight: true, art: "structure/portao" },
  // Casa inicial (fase B): já nasce em volta da bandeira; não se constrói.
  parede_casa: { name: "Parede da casa", cost: 0, health: 300, passable: "none", blocksSight: true, art: "structure/parede_casa" },
  porta: { name: "Porta", cost: 0, health: 200, passable: "team", blocksSight: true, art: "structure/porta" },
  escada: { name: "Escada", cost: 0, health: 300, passable: "all", blocksSight: false, art: "structure/escada" },
};

// Meio-lado (em células) do quadrado em volta da própria bandeira onde o time pode construir.
export const BASE_BUILD_RADIUS = 14;

// A célula está dentro do quadrado de construção da bandeira?
export function inBuildArea(flag: { x: number; y: number }, x: number, y: number, radius = BASE_BUILD_RADIUS): boolean {
  return Math.abs(x - flag.x) <= radius && Math.abs(y - flag.y) <= radius;
}
// Até onde o jogador alcança para construir ou desmontar, do centro dele.
export const BUILD_REACH = 4;

// `indestructible` (be33): as quinas e a escada da casa não levam dano nem se desmontam.
export type Structure = { type: StructureType; team: Team; health: number; ownerId: string; indestructible?: boolean };

// Quem do time `team` atravessa uma peça do time `owner`.
export function passes(type: StructureType, owner: Team, team: Team): boolean {
  const { passable } = STRUCTURES[type];
  return passable === "all" || (passable === "team" && owner === team);
}

// O que a tela recebe de cada construção à vista (coordenadas da view).
export type VisibleStructure = { x: number; y: number; type: StructureType; team: Team; health: number };
