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
  // Canto de baixo do lado da porta (a escada usa o outro).
  estacao_cura: { name: "a Estação de Cura", cost: { materiais: 50, industrial: 20 }, offset: { x: 2, y: 2 } },
};

// Até onde o jogador alcança para consertar, do centro do boneco ao centro da célula.
export const REPAIR_REACH = 2;

// Estação de cura consertada: `amount` de vida a cada `everyMs` para o time dentro do cômodo. Levar dano
// segura a cura por `delayAfterDamageMs`.
export const HEALING_STATION = { amount: 5, everyMs: 1000, delayAfterDamageMs: 3000 };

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

// A construção do time ainda precisa de conserto?
function isBroken(cave: Cave, team: Team, building: BaseBuildingId, at: Position): boolean {
  // A estação é chão (não é estrutura): quem diz se está pronta é o campo dela.
  if (building === "estacao_cura") return cave.stations.some((station) => station.team === team && !station.built);
  return cave.structures.get(at.y * cave.map.width + at.x)?.type === "armazem_quebrado";
}

// O que o jogador pode consertar agora (o mais perto): vivo, no chão, dentro do cômodo da própria casa e ao alcance.
export function repairTarget(cave: Cave, player: CavePlayer): RepairTarget | null {
  if (player.dead || player.floor !== 0) return null;
  const house = cave.houses.find((candidate) => candidate.team === player.team);
  if (!house || !inRoom(house, player.position.x, player.position.y)) return null;
  const targets = (Object.keys(BASE_BUILDINGS) as BaseBuildingId[]).flatMap((building) => {
    const at = buildingSpot(house, building);
    const distance = Math.hypot(at.x - player.exact.x, at.y - player.exact.y);
    return distance <= REPAIR_REACH && isBroken(cave, player.team, building, at) ? [{ building, at, distance }] : [];
  });
  return targets.sort((a, b) => a.distance - b.distance)[0] ?? null;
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
  if (materiais === missing.materiais && industrial === missing.industrial) finishRepair(cave, player.team, target);
  return true;
}

// Conserto completo: a estação passa a curar; o armazém fica inteiro e vazio.
function finishRepair(cave: Cave, team: Team, { building, at }: RepairTarget) {
  if (building === "estacao_cura") {
    for (const station of cave.stations) if (station.team === team) station.built = true;
    return;
  }
  const { health } = STRUCTURES.armazem;
  cave.structures.set(at.y * cave.map.width + at.x, { type: "armazem", team, health, ownerId: "" });
  cave.warehouses[team] = newWarehouse(at);
}
