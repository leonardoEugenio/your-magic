import { inRoom } from "@/app/game/house-area";
import { newWarehouse } from "@/app/game/warehouse";
import type { BaseBuildingId, RepairMaterials } from "@/app/types/base-building";
import type { Cave, CavePlayer, House, Position } from "@/app/types/cave";
import type { Team } from "@/app/types/room";
import { STRUCTURES } from "@/app/types/structure";

// Construções que já nascem quebradas na casa do time e se consertam com F.
// Preços, posições e alcance ficam só aqui.

type BaseBuilding = {
  // Como o balão chama a construção, já com o artigo.
  name: string;
  cost: RepairMaterials;
  // Célula dentro do cômodo, a partir do meio da casa: `x` positivo vai para o lado da porta, `y` para baixo.
  offset: Position;
};

export const BASE_BUILDINGS: Record<BaseBuildingId, BaseBuilding> = {
  // Canto de cima do lado da porta (a loja usa o outro).
  armazem: { name: "o Armazém", cost: { materiais: 60, industrial: 0 }, offset: { x: 2, y: -2 } },
  // Meio da parede de baixo.
  estacao_cura: { name: "a Estação de Cura", cost: { materiais: 50, industrial: 20 }, offset: { x: 0, y: 2 } },
};

// Até onde o jogador alcança para consertar, do centro do boneco ao centro da célula.
export const REPAIR_REACH = 2;

// A célula da construção na casa.
export function buildingSpot(house: House, building: BaseBuildingId): Position {
  const half = Math.floor(house.size / 2);
  const towardDoor = house.door.x > house.x + half ? 1 : -1;
  const { offset } = BASE_BUILDINGS[building];
  return { x: house.x + half + towardDoor * offset.x, y: house.y + half + offset.y };
}

const nothingDelivered = (): Record<BaseBuildingId, RepairMaterials> => ({
  armazem: { materiais: 0, industrial: 0 },
  estacao_cura: { materiais: 0, industrial: 0 },
});

// O que cada time já entregou no começo da partida: nada.
export const noRepairs = (): Cave["repairs"] => ({ vermelho: nothingDelivered(), azul: nothingDelivered() });

export function missingFor(cave: Cave, team: Team, building: BaseBuildingId): RepairMaterials {
  const { cost } = BASE_BUILDINGS[building];
  const delivered = cave.repairs[team][building];
  return { materiais: cost.materiais - delivered.materiais, industrial: cost.industrial - delivered.industrial };
}

// O conserto começa do zero (a construção voltou a quebrar).
export function resetRepair(cave: Cave, team: Team, building: BaseBuildingId): void {
  cave.repairs[team][building] = { materiais: 0, industrial: 0 };
}

export type RepairTarget = { building: BaseBuildingId; at: Position; distance: number };

// O que o jogador pode consertar agora: vivo, no chão, dentro do cômodo da própria casa e ao alcance.
export function repairTarget(cave: Cave, player: CavePlayer): RepairTarget | null {
  if (player.dead || player.floor !== 0) return null;
  const house = cave.houses.find((candidate) => candidate.team === player.team);
  if (!house || !inRoom(house, player.position.x, player.position.y)) return null;
  const at = buildingSpot(house, "armazem");
  if (cave.structures.get(at.y * cave.map.width + at.x)?.type !== "armazem_quebrado") return null;
  const distance = Math.hypot(at.x - player.exact.x, at.y - player.exact.y);
  return distance <= REPAIR_REACH ? { building: "armazem", at, distance } : null;
}

// Tecla F: entrega o que o jogador tem do que ainda falta; completando, a construção fica pronta.
// Devolve true se havia o que consertar (mesmo sem material, para o F não detonar o C4).
export function repair(cave: Cave, player: CavePlayer): boolean {
  const target = repairTarget(cave, player);
  if (!target) return false;
  const missing = missingFor(cave, player.team, target.building);
  const materiais = Math.min(player.points, missing.materiais);
  const industrial = Math.min(player.industrial, missing.industrial);
  if (materiais === 0 && industrial === 0) {
    cave.notices.push({ code: "NO_REPAIR_MATERIAL", playerId: player.id });
    return true;
  }
  player.points -= materiais;
  player.industrial -= industrial;
  const delivered = cave.repairs[player.team][target.building];
  delivered.materiais += materiais;
  delivered.industrial += industrial;
  if (materiais === missing.materiais && industrial === missing.industrial) finishWarehouse(cave, player.team, target.at);
  return true;
}

// O armazém consertado: inteiro e vazio.
function finishWarehouse(cave: Cave, team: Team, at: Position) {
  const { health } = STRUCTURES.armazem;
  cave.structures.set(at.y * cave.map.width + at.x, { type: "armazem", team, health, ownerId: "" });
  cave.warehouses[team] = newWarehouse(at);
}
