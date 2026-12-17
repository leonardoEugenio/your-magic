import { areaCells, breakArea } from "@/app/game/area";
import { cheatOn } from "@/app/game/cheats";
import { damagePlayer } from "@/app/game/health";
import { startKnockback } from "@/app/game/knockback";
import { snapStep } from "@/app/game/slide";
import { hitStructure, structureAt } from "@/app/game/structures";
import { emitSound } from "@/app/game/sound";
import type { Cave, CavePlayer, PlantedCharge, Position } from "@/app/types/cave";

// Quanto tempo a explosão fica na caverna para a tela animar (ASM-101).
export const EXPLOSION_MS = 600;
// Dano do C4 colado (até 1 bloco): mata. Cada bloco a mais tira 20; cada C4
// extra na mesma célula soma 20 em cada anel e 1 no raio (ASM-096).
const C4_DAMAGE = 100;
const C4_STEP = 20;
// be52: cada explosão tira o dobro de UM muro só (o mais perto, a até 1 bloco), que cai de primeira.
// Os outros muros, o portão e a torreta levam o dano normal (a metade). A casa não leva dano (indestrutível).
const C4_WALL_FACTOR = 2;
// Quantas células o C4 empurra quem sobrevive (be17, ASM-115).
const C4_PUSH_CELLS = 3;

// Explosão ainda sem hora (a mina quebrada por golpe não sabe o relógio):
// clearOldExplosions carimba a hora dela no próximo tique.
const UNSTAMPED = -Infinity;

let nextChargeId = 1;
let nextExplosionId = 1;

// Registra uma explosão na caverna para a tela animar (C4 e mina, be19).
export function addExplosion(cave: Cave, position: Position, radius: number, now = UNSTAMPED): void {
  cave.explosions.push({ id: nextExplosionId++, position: { ...position }, radius, at: now });
  emitSound(cave, "bomba", position);
}

// Itens no chão por partida (be31, ASM-214/215): os C4 plantados de todos os
// jogadores. Construções não contam.
export const GROUND_ITEM_LIMIT = 20;
// Quantos C4 cabem empilhados na mesma célula, de qualquer dono (be31, ASM-217).
export const CHARGES_PER_CELL = 2;

// Espaço com C4 na mão: planta na célula do jogador e gasta 1 carga.
// Quem chama confere que a arma está pronta, é `plantable` e o intervalo.
// Chão cheio ou célula já com 2 C4: não planta, não gasta carga e avisa o jogador.
export function plant(cave: Cave, player: CavePlayer): "planted" | "no-ammo" | "ground-full" | "cell-full" {
  const slot = player.slots[player.selectedSlot];
  const unlimited = cheatOn(player, "infiniteAmmo");
  if (!slot || (slot.ammo <= 0 && !unlimited)) return "no-ammo";
  if (cave.charges.length >= GROUND_ITEM_LIMIT) {
    cave.notices.push({ code: "GROUND_FULL", playerId: player.id });
    return "ground-full";
  }
  const { x, y } = player.position;
  if (cave.charges.filter(({ position }) => position.x === x && position.y === y).length >= CHARGES_PER_CELL) {
    cave.notices.push({ code: "CELL_FULL", playerId: player.id });
    return "cell-full";
  }
  if (!unlimited) slot.ammo -= 1;
  cave.charges.push({ id: nextChargeId++, ownerId: player.id, position: { ...player.position }, weapon: slot.weapon });
  return "planted";
}

// Dano do C4 em quem está a `distance` blocos (o maior entre Δx e Δy), com
// `stacked` C4 na mesma célula.
export function c4DamageAt(distance: number, stacked: number): number {
  return C4_DAMAGE + C4_STEP * (stacked - 1) - C4_STEP * Math.max(0, distance - 1);
}

// Dano de um C4 numa construção a `distance` blocos: `perCharge` (100) colado,
// 20 a menos a cada bloco além do primeiro. C4 empilhados na mesma célula
// somam: 2 juntos = 2 explosões inteiras (derrubam um muro, be32).
export function c4StructureDamageAt(perCharge: number, distance: number, stacked: number): number {
  return stacked * Math.max(0, perCharge - C4_STEP * Math.max(0, distance - 1));
}

// be52: o muro que a explosão derruba de primeira: o mais perto do C4, a até 1 bloco
// (de lado antes da diagonal). Sem muro colado, nenhum.
function nearestWall(cave: Cave, center: Position, cells: Position[]): Position | undefined {
  const near = cells.filter((cell) => {
    const away = Math.max(Math.abs(cell.x - center.x), Math.abs(cell.y - center.y));
    return away <= 1 && structureAt(cave, cell.x, cell.y)?.type === "muro";
  });
  const distance = (cell: Position) => Math.hypot(cell.x - center.x, cell.y - center.y);
  return near.sort((a, b) => distance(a) - distance(b))[0];
}

// Os C4 do dono agrupados por célula.
function byCell(charges: PlantedCharge[]): PlantedCharge[][] {
  const groups = new Map<string, PlantedCharge[]>();
  for (const charge of charges) {
    const key = `${charge.position.x},${charge.position.y}`;
    groups.set(key, [...(groups.get(key) ?? []), charge]);
  }
  return [...groups.values()];
}

// Tecla F: explode todos os C4 do jogador, que somem da caverna. Não gasta
// carga. Vários C4 na mesma célula viram uma explosão maior (raio + 1 por C4
// extra) e mais forte. Inimigos e o próprio dono (be17: quem aciona também
// se fere) perdem vida pela distância; aliados, não. Quem sobrevive no raio
// (inimigo, dono e aliados) é empurrado 3 células para longe do C4, célula a
// célula ao longo do tempo (be30, app/game/knockback.ts).
// Devolve quantas paredes quebraram.
export function detonate(cave: Cave, id: string, now = 0): number {
  const owner = cave.players.get(id);
  const mine = cave.charges.filter((charge) => charge.ownerId === id);
  cave.charges = cave.charges.filter((charge) => charge.ownerId !== id);

  let broken = 0;
  for (const group of byCell(mine)) {
    const { position, weapon } = group[0];
    const radius = Math.round(weapon.explosion_radius) + group.length - 1;
    // A pedra da caverna leva o dano de sempre; as construções, o dano por distância.
    broken += breakArea(cave, owner, position, "right", { ...weapon, explosion_radius: radius }, false, true);
    const cells = areaCells(position, radius, weapon.explosion_shape, "right");
    const wall = nearestWall(cave, position, cells);
    for (const cell of cells) {
      const away = Math.max(Math.abs(cell.x - position.x), Math.abs(cell.y - position.y));
      const factor = cell === wall ? C4_WALL_FACTOR : 1;
      hitStructure(cave, owner, cell.x, cell.y, factor * c4StructureDamageAt(weapon.structureDamage ?? 0, away, group.length));
    }
    addExplosion(cave, position, radius, now);

    const survivors: { target: CavePlayer; distance: number; step: Position }[] = [];
    for (const target of [...cave.players.values()]) {
      // A bomba está no chão: quem está no telhado não leva dano nem empurrão.
      if (target.floor !== 0) continue;
      const dx = target.position.x - position.x;
      const dy = target.position.y - position.y;
      const distance = Math.max(Math.abs(dx), Math.abs(dy));
      if (distance > radius) continue;
      // Direção do empurrão: do centro até o jogador; em cima do C4, a mira.
      const angle = distance === 0 ? target.aimAngle : (Math.atan2(dy, dx) * 180) / Math.PI;
      // Sem atacante, damagePlayer fere qualquer um: é assim que o dono se fere.
      const attacker = target === owner ? undefined : owner;
      const result = damagePlayer(cave, attacker, target, c4DamageAt(distance, group.length), { how: "c4" });
      if (result !== "died") survivors.push({ target, distance, step: snapStep(angle) });
    }
    // Do mais longe para o mais perto, para ninguém bloquear quem vem atrás.
    survivors.sort((a, b) => b.distance - a.distance);
    for (const { target, step } of survivors) startKnockback(target, step, C4_PUSH_CELLS, now);
  }
  return broken;
}

// Tira da caverna as explosões que já terminaram. Devolve true se tirou alguma.
export function clearOldExplosions(cave: Cave, now: number): boolean {
  const before = cave.explosions.length;
  for (const explosion of cave.explosions) {
    if (explosion.at === UNSTAMPED) explosion.at = now;
  }
  cave.explosions = cave.explosions.filter((explosion) => now - explosion.at < EXPLOSION_MS);
  return cave.explosions.length !== before;
}
