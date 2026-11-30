import { BODY_HALF } from "@/app/game/body";
import { cheatOn } from "@/app/game/cheats";
import { gainMatter } from "@/app/game/forge";
import { cellAt } from "@/app/game/grid";
import { inRoom } from "@/app/game/house-area";
import { isOpenGround } from "@/app/game/blocks";
import type { Cave, CavePlayer, CellChar } from "@/app/types/cave";
import type { Team } from "@/app/types/room";
import { BASE_BUILD_RADIUS, BUILD_REACH, inBuildArea, passes, STRUCTURES, type BuildableType, type VisibleStructure } from "@/app/types/structure";

// Construções no motor do jogo. Ficam numa camada própria (cave.structures,
// por índice da célula), em cima do chão. Para golpes, tiros e visão elas
// contam como parede; só o time inimigo tira vida delas.

const indexOf = (cave: Cave, x: number, y: number) => y * cave.map.width + x;

export const structureAt = (cave: Cave, x: number, y: number) => cave.structures.get(indexOf(cave, x, y));

// Como golpes, tiros e visão enxergam a célula: construção conta como parede.
export function terrainAt(cave: Cave, x: number, y: number): CellChar | undefined {
  return structureAt(cave, x, y) ? "#" : cellAt(cave.map, x, y);
}

// A construção na célula bloqueia a visão? (A escada não.)
export function blocksSightAt(cave: Cave, x: number, y: number): boolean {
  const structure = structureAt(cave, x, y);
  return structure !== undefined && STRUCTURES[structure.type].blocksSight;
}

// Assinatura das construções que tapam a visão: a visão guardada por jogador
// (vision.ts) vale só enquanto ela não muda.
export function sightBlockers(cave: Cave): string {
  let key = "";
  for (const [index, structure] of cave.structures) if (STRUCTURES[structure.type].blocksSight) key += `${index},`;
  return key;
}

// O corpo de um jogador do time `team` não entra na célula?
export function blocksBody(cave: Cave, x: number, y: number, team: Team): boolean {
  const structure = structureAt(cave, x, y);
  if (structure) return !passes(structure.type, structure.team, team);
  return !isOpenGround(cellAt(cave.map, x, y));
}

// Um golpe de `attacker` nesta célula machuca a construção (só inimigo; quina
// e escada da casa nunca, be33).
// Devolve true se havia construção ali (mesmo sendo do próprio time).
export function hitStructure(cave: Cave, attacker: CavePlayer | undefined, x: number, y: number, damage: number): boolean {
  const structure = structureAt(cave, x, y);
  if (!structure) return false;
  if (!attacker || attacker.team === structure.team || structure.indestructible) return true;
  structure.health -= cheatOn(attacker, "instantBreak") ? Infinity : damage;
  if (structure.health <= 0) {
    cave.structures.delete(indexOf(cave, x, y));
    gainMatter(attacker);
  }
  return true;
}

export type BuildResult = "built" | "no-matter" | "out-of-base" | "too-far" | "occupied" | "on-roof" | "in-house" | "unknown-player";

export function build(cave: Cave, playerId: string, type: BuildableType, x: number, y: number): BuildResult {
  const player = cave.players.get(playerId);
  if (!player) return "unknown-player";
  // Do telhado não se constrói no chão, e dentro da casa (o cômodo) ninguém constrói.
  if (player.floor === 1) return "on-roof";
  if (cave.houses.some((house) => inRoom(house, x, y))) return "in-house";
  const flag = cave.map.flags[player.team];
  // Cheat de teste: constrói de graça, em qualquer lugar e a qualquer distância.
  const free = cheatOn(player, "freeBuild");
  if (!free && !inBuildArea(flag, x, y)) return "out-of-base";
  if (!free && Math.hypot(x - player.exact.x, y - player.exact.y) > BUILD_REACH) return "too-far";
  if (cellAt(cave.map, x, y) !== "." || structureAt(cave, x, y) || someoneOn(cave, x, y)) return "occupied";
  const { cost, health } = STRUCTURES[type];
  if (!free && player.points < cost) return "no-matter";
  if (!free) player.points -= cost;
  cave.structures.set(indexOf(cave, x, y), { type, team: player.team, health, ownerId: player.id });
  return "built";
}

export type DismantleResult = "dismantled" | "not-yours" | "indestructible" | "too-far" | "empty" | "on-roof" | "unknown-player";

// Desmonta uma construção do próprio time e devolve metade do custo.
export function dismantle(cave: Cave, playerId: string, x: number, y: number): DismantleResult {
  const player = cave.players.get(playerId);
  if (!player) return "unknown-player";
  if (player.floor === 1) return "on-roof";
  const structure = structureAt(cave, x, y);
  if (!structure) return "empty";
  if (structure.team !== player.team) return "not-yours";
  if (structure.indestructible) return "indestructible";
  if (Math.hypot(x - player.exact.x, y - player.exact.y) > BUILD_REACH) return "too-far";
  cave.structures.delete(indexOf(cave, x, y));
  player.points += Math.floor(STRUCTURES[structure.type].cost / 2);
  return "dismantled";
}

// Algum boneco encosta na célula? (Não dá para construir em cima de ninguém.)
function someoneOn(cave: Cave, x: number, y: number): boolean {
  const reach = 0.5 + BODY_HALF;
  for (const player of cave.players.values()) {
    // Quem está no telhado não está no chão: não impede de construir embaixo dele.
    if (player.floor === 1) continue;
    if (Math.abs(player.exact.x - x) < reach && Math.abs(player.exact.y - y) < reach) return true;
  }
  return false;
}

// O que a view leva das construções: as que estão à vista (coordenadas da
// view) e a área de construção do time (bandeira e raio, coordenadas do mapa).
export function structureView(cave: Cave, me: CavePlayer, originX: number, originY: number, rows: string[], all = false) {
  const structures: VisibleStructure[] = [];
  for (const [index, structure] of cave.structures) {
    const x = (index % cave.map.width) - originX;
    const y = Math.floor(index / cave.map.width) - originY;
    if (!all && (rows[y]?.[x] === undefined || rows[y][x] === " ")) continue;
    structures.push({ x, y, type: structure.type, team: structure.team, health: structure.health });
  }
  const flag = cave.map.flags[me.team];
  return { structures, base: { x: flag.x, y: flag.y, radius: BASE_BUILD_RADIUS }, houses: cave.houses, selfFloor: me.floor };
}
