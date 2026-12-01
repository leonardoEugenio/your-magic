import { BODY_HALF } from "@/app/game/body";
import { cheatOn } from "@/app/game/cheats";
import { gainMatter } from "@/app/game/forge";
import { cellAt } from "@/app/game/grid";
import { inRoom } from "@/app/game/house-area";
import { isOpenGround } from "@/app/game/blocks";
import { emitSound } from "@/app/game/sound";
import type { Cave, CavePlayer, CellChar } from "@/app/types/cave";
import type { Team } from "@/app/types/room";
import { BASE_BUILD_RADIUS, BUILD_REACH, inBuildArea, isWallPiece, passes, STRUCTURES, TOWER_STEP, type PlaceableType, type TowerDirection, type VisibleStructure } from "@/app/types/structure";
import { newTurret } from "@/app/game/turret-catalog";
import { isReady, type WeaponSlot } from "@/app/types/weapon";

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
  if (structure.mate === undefined) return;
  for (const player of cave.players.values()) {
    if (player.floor === 1 && cells.includes(indexOf(cave, player.position.x, player.position.y))) player.floor = 0;
  }
}

// "no-item" (be39): a torreta não está na mão do jogador.
export type BuildResult = "built" | "no-matter" | "out-of-base" | "too-far" | "occupied" | "on-roof" | "in-house" | "behind-wall" | "no-item" | "unknown-player";

// A torreta pronta que o jogador tem na mão (o espaço selecionado), se houver.
function turretInHand(player: CavePlayer): WeaponSlot | undefined {
  const slot = player.slots[player.selectedSlot];
  return slot && isReady(slot) && slot.weapon.turret ? slot : undefined;
}

// Coloca a peça na célula (x, y). A torreta (be39) não custa aqui: já foi paga na loja, e sai
// da barra ao ser colocada; as demais custam matéria.
export function build(cave: Cave, playerId: string, type: PlaceableType, x: number, y: number, direction: TowerDirection = "right"): BuildResult {
  const player = cave.players.get(playerId);
  if (!player) return "unknown-player";
  // Do telhado não se constrói no chão, e dentro da casa (o cômodo) ninguém constrói.
  if (player.floor === 1) return "on-roof";
  const turretSlot = type === "torreta" ? turretInHand(player) : undefined;
  if (type === "torreta" && !turretSlot) return "no-item";
  const flag = cave.map.flags[player.team];
  // Cheat de teste: constrói de graça, em qualquer lugar e a qualquer distância.
  const free = cheatOn(player, "freeBuild");
  // A torre ocupa a célula clicada (a entrada) e a vizinha no lado escolhido (a plataforma).
  const step = TOWER_STEP[direction];
  const cells = type === "torre" ? [{ x, y }, { x: x + step.x, y: y + step.y }] : [{ x, y }];
  for (const cell of cells) {
    if (cave.houses.some((house) => inRoom(house, cell.x, cell.y))) return "in-house";
    if (!free && !inBuildArea(flag, cell.x, cell.y)) return "out-of-base";
    if (!free && Math.hypot(cell.x - player.exact.x, cell.y - player.exact.y) > BUILD_REACH) return "too-far";
    if (cellAt(cave.map, cell.x, cell.y) !== "." || structureAt(cave, cell.x, cell.y) || someoneOn(cave, cell.x, cell.y)) return "occupied";
  }
  // A torre fica no lugar de um muro, não atrás dele: se atrás da plataforma já há uma parede, não vale.
  if (type === "torre" && isWallPiece(structureAt(cave, cells[1].x + step.x, cells[1].y + step.y)?.type ?? "torre")) return "behind-wall";
  const { cost, health } = STRUCTURES[type];
  const price = turretSlot ? 0 : cost;
  if (!free && player.points < price) return "no-matter";
  if (!free) player.points -= price;
  const base = { team: player.team, health, ownerId: player.id };
  emitSound(cave, "construcao-colocada", { x, y });
  if (turretSlot?.weapon.turret) {
    cave.structures.set(indexOf(cave, x, y), { type, ...base, turret: newTurret(turretSlot.weapon.turret, player.team) });
    player.slots[player.selectedSlot] = null;
    player.selectedSlot = 0;
    return "built";
  }
  if (type !== "torre") {
    cave.structures.set(indexOf(cave, x, y), { type, ...base });
    return "built";
  }
  const [entrance, platform] = cells.map((cell) => indexOf(cave, cell.x, cell.y));
  cave.structures.set(entrance, { type: "torre_entrada", ...base, mate: platform });
  cave.structures.set(platform, { type: "torre_plataforma", ...base, mate: entrance });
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
  // A torre sai inteira (as duas células) e devolve metade do preço dela.
  const refund = structure.mate === undefined ? STRUCTURES[structure.type].cost : STRUCTURES.torre.cost;
  removeStructure(cave, indexOf(cave, x, y));
  player.points += Math.floor(refund / 2);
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
