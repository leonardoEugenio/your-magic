import { BODY_HALF } from "@/app/game/body";
import { cheatOn } from "@/app/game/cheats";
import { gainMatter } from "@/app/game/forge";
import { cellAt } from "@/app/game/grid";
import { inRoom } from "@/app/game/house-area";
import { isOpenGround } from "@/app/game/blocks";
import { emitSound } from "@/app/game/sound";
import type { Cave, CavePlayer, CellChar } from "@/app/types/cave";
import type { Team } from "@/app/types/room";
import { BASE_BUILD_RADIUS, BUILD_REACH, inBuildArea, isWallPiece, passes, STRUCTURES, atTeamLimit, TOWER_STEP, type BuildableType, type TowerDirection, type VisibleStructure } from "@/app/types/structure";
import { newTurret } from "@/app/game/turret-catalog";
import { blocksDoorway, dismantleWarehouse, loseWarehouse, newWarehouse } from "@/app/game/warehouse";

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
    removeStructure(cave, indexOf(cave, x, y));
    gainMatter(attacker);
  }
  return true;
}

// Tira a construção da célula. A torre cai inteira (as duas células) e quem
// estava em cima dela volta para o chão.
export function removeStructure(cave: Cave, index: number): void {
  const structure = cave.structures.get(index);
  if (!structure) return;
  const cells = structure.mate === undefined ? [index] : [index, structure.mate];
  for (const cell of cells) cave.structures.delete(cell);
  // Sem o armazém, o time perde tudo o que havia nele.
  if (structure.type === "armazem") loseWarehouse(cave, structure.team);
  if (structure.mate === undefined) return;
  for (const player of cave.players.values()) {
    if (player.floor === 1 && cells.includes(indexOf(cave, player.position.x, player.position.y))) player.floor = 0;
  }
}

// "no-industrial" (be39): falta material industrial (a torreta cobra também).
// "no-warehouse": só se constrói com o armazém do time de pé · "has-warehouse": o time já tem um armazém ·
// "door-blocked": o armazém não pode tapar a passagem da porta da casa · "no-permit": o armazém se compra na loja da casa antes de colocar.
export type BuildResult = "built" | "no-matter" | "no-industrial" | "out-of-base" | "too-far" | "occupied" | "on-roof" | "in-house" | "behind-wall" | "no-warehouse" | "has-warehouse" | "door-blocked" | "no-permit" | "limit" | "unknown-player";

// Cobra a peça. O armazém sai dos materiais do jogador; as outras saem do armazém do time (nunca dos
// materiais do jogador). Devolve o motivo da recusa, ou null com a peça já paga.
function charge(cave: Cave, player: CavePlayer, type: BuildableType): BuildResult | null {
  const { cost, industrialCost = 0 } = STRUCTURES[type];
  if (type === "armazem") {
    if (player.points < cost) return "no-matter";
    player.points -= cost;
    return null;
  }
  const warehouse = cave.warehouses[player.team];
  if (!warehouse) return "no-warehouse";
  if (warehouse.points < cost) return "no-matter";
  if (warehouse.industrial < industrialCost) return "no-industrial";
  warehouse.points -= cost;
  warehouse.industrial -= industrialCost;
  return null;
}

export function build(cave: Cave, playerId: string, type: BuildableType, x: number, y: number, direction: TowerDirection = "right"): BuildResult {
  const player = cave.players.get(playerId);
  if (!player) return "unknown-player";
  // Do telhado não se constrói no chão, e dentro da casa (o cômodo) ninguém constrói.
  if (player.floor === 1) return "on-roof";
  const flag = cave.map.flags[player.team];
  // Cheat de teste: constrói de graça, em qualquer lugar e a qualquer distância.
  const free = cheatOn(player, "freeBuild");
  // A torre ocupa a célula clicada (a entrada) e a vizinha no lado escolhido (a plataforma).
  const step = TOWER_STEP[direction];
  if (type === "armazem" && cave.warehouses[player.team]) return "has-warehouse";
  if (type === "armazem" && !free && !player.warehousePermit) return "no-permit";
  const cells = type === "torre" ? [{ x, y }, { x: x + step.x, y: y + step.y }] : [{ x, y }];
  for (const cell of cells) {
    // Dentro do cômodo só se põe o armazém, e nunca na bandeira nem na frente da porta.
    if (type !== "armazem" && cave.houses.some((house) => inRoom(house, cell.x, cell.y))) return "in-house";
    if (type === "armazem" && blocksDoorway(cave, cell.x, cell.y)) return "door-blocked";
    if (!free && !inBuildArea(flag, cell.x, cell.y)) return "out-of-base";
    if (!free && Math.hypot(cell.x - player.exact.x, cell.y - player.exact.y) > BUILD_REACH) return "too-far";
    if (cellAt(cave.map, cell.x, cell.y) !== "." || structureAt(cave, cell.x, cell.y) || someoneOn(cave, cell.x, cell.y)) return "occupied";
  }
  // A torre fica no lugar de um muro, não atrás dele: se atrás da plataforma já há uma parede, não vale.
  if (type === "torre" && isWallPiece(structureAt(cave, cells[1].x + step.x, cells[1].y + step.y)?.type ?? "torre")) return "behind-wall";
  if (!free && atTeamLimit(cave.structures.values(), player.team, type)) return "limit";
  const refusal = free ? null : charge(cave, player, type);
  if (refusal) return refusal;
  const { health } = STRUCTURES[type];
  const base = { team: player.team, health, ownerId: player.id };
  emitSound(cave, "construcao-colocada", { x, y });
  if (type === "torreta") {
    cave.structures.set(indexOf(cave, x, y), { type, ...base, turret: newTurret("torreta", player.team) });
    return "built";
  }
  if (type !== "torre") {
    cave.structures.set(indexOf(cave, x, y), { type, ...base });
    if (type === "armazem") {
      cave.warehouses[player.team] = newWarehouse({ x, y });
      player.warehousePermit = false;
    }
    return "built";
  }
  const [entrance, platform] = cells.map((cell) => indexOf(cave, cell.x, cell.y));
  cave.structures.set(entrance, { type: "torre_entrada", ...base, mate: platform });
  cave.structures.set(platform, { type: "torre_plataforma", ...base, mate: entrance });
  return "built";
}

export type DismantleResult = "dismantled" | "not-yours" | "indestructible" | "too-far" | "empty" | "on-roof" | "unknown-player";

// Desmonta uma construção do próprio time e devolve metade do custo ao armazém.
export function dismantle(cave: Cave, playerId: string, x: number, y: number): DismantleResult {
  const player = cave.players.get(playerId);
  if (!player) return "unknown-player";
  if (player.floor === 1) return "on-roof";
  const structure = structureAt(cave, x, y);
  if (!structure) return "empty";
  if (structure.team !== player.team) return "not-yours";
  if (structure.indestructible) return "indestructible";
  if (Math.hypot(x - player.exact.x, y - player.exact.y) > BUILD_REACH) return "too-far";
  // O armazém desmontado leva metade de tudo o que guardava; a outra metade fica com quem desmontou.
  if (structure.type === "armazem") dismantleWarehouse(cave, player);
  // A torre sai inteira (as duas células) e devolve metade do preço dela.
  const refund = structure.mate === undefined ? STRUCTURES[structure.type].cost : STRUCTURES.torre.cost;
  removeStructure(cave, indexOf(cave, x, y));
  // A metade do preço volta para o armazém do time (de onde saiu); sem armazém de pé, fica com quem desmontou.
  if (structure.type === "armazem") return "dismantled";
  (cave.warehouses[player.team] ?? player).points += Math.floor(refund / 2);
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
// `sight` (mirando com luneta): construções à vista fora da janela também vão.
export function structureView(cave: Cave, me: CavePlayer, originX: number, originY: number, rows: string[], all = false, sight: string[] | 0 = 0) {
  const structures: VisibleStructure[] = [];
  for (const [index, structure] of cave.structures) {
    const x = (index % cave.map.width) - originX;
    const y = Math.floor(index / cave.map.width) - originY;
    const shown = rows[y]?.[x] ?? (sight ? sight[y + originY]?.[x + originX] : undefined);
    if (!all && (shown === undefined || shown === " ")) continue;
    // Torreta (be39): o ângulo do cano para todos; a munição, só para o próprio time.
    const turret = structure.turret && { angle: Math.round(structure.turret.angle * 10) / 10, ...(structure.team === me.team && { ammo: structure.turret.ammo }) };
    structures.push({ x, y, type: structure.type, team: structure.team, health: structure.health, ...(turret && { turret }) });
  }
  const flag = cave.map.flags[me.team];
  return { structures, base: { x: flag.x, y: flag.y, radius: BASE_BUILD_RADIUS }, houses: cave.houses, selfFloor: me.floor };
}
