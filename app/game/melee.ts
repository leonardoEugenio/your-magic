import { breakArea, damageWalls } from "@/app/game/area";
import { slide, snapStep } from "@/app/game/slide";
import { isBreakable, isOpenGround } from "@/app/game/blocks";
import { damagePlayer, enemyAt, playerDamageOf } from "@/app/game/health";
import { angleForDirection, directionForAngle } from "@/app/game/grid";
import { terrainAt } from "@/app/game/structures";
import { STARTING_PUNCH, type Cave, type CavePlayer, type Position } from "@/app/types/cave";
import { isReady, type Weapon } from "@/app/types/weapon";

// O golpe automático (andar contra a parede) é mais lento que o Espaço:
// espera o dobro do intervalo da arma desde o último golpe.
export const AUTO_HIT_COOLDOWN_FACTOR = 2;

// Soco em bloco (be21): depois de acertar um bloco, o soco espera 300 ms — o
// mesmo intervalo da Picareta. Os dois quebram um bloco por golpe; a Picareta
// ganha no dano (o dobro).
// No ar ou em jogador o soco segue com os 100 ms dele, base do preço das armas.
export const PUNCH_BLOCK_COOLDOWN_MS = 300;

export const isPunch = (weapon: Weapon) => weapon.name === STARTING_PUNCH.name;

// Ainda dentro da espera do soco em bloco? `factor` é o do golpe automático.
export function punchBlockResting(player: CavePlayer, weapon: Weapon, now: number, factor = 1): boolean {
  return isPunch(weapon) && now - (player.punchBlockAt ?? -Infinity) < PUNCH_BLOCK_COOLDOWN_MS * factor;
}

export type AutoHitResult = "punched" | "too-soon" | "no-melee";

// Andar contra uma parede com uma arma corpo a corpo pronta bate na parede
// (e a área do impacto ou da explosão da arma, be08). Espaço vazio, arma em
// construção ou à distância não fazem nada aqui.
export function autoHit(cave: Cave, player: CavePlayer, target: Position, now: number): AutoHitResult {
  const slot = player.slots[player.selectedSlot];
  if (!slot || !isReady(slot) || slot.weapon.weapon_type !== "corpo_a_corpo") return "no-melee";
  if (now - player.lastPunchAt < slot.weapon.cooldown * AUTO_HIT_COOLDOWN_FACTOR) return "too-soon";
  if (punchBlockResting(player, slot.weapon, now, AUTO_HIT_COOLDOWN_FACTOR)) return "too-soon";

  player.lastPunchAt = now;
  if (isPunch(slot.weapon)) player.punchBlockAt = now;
  player.punches += 1;
  // O braço vai até o bloco empurrado, não para a mira (be21).
  player.hitAngle = angleForDirection(player.facing);
  if (slot.weapon.digArea) {
    // Picareta (ASM-111): o golpe automático cava a mesma área do Espaço.
    const step = snapStep(angleForDirection(player.facing));
    damageWalls(cave, player, digCells(player.position, step, slot.weapon.digArea), slot.weapon, slot.weapon.matterCap);
  } else {
    breakArea(cave, player, target, player.facing, slot.weapon, true);
  }
  return "punched";
}

// Células que uma arma com `digArea` (Picareta, be17) atinge à frente de
// `from`, na direção `step` (uma das 8 direções).
// Reta: `depth` células para a frente por `width` de largura, deslocadas meia
// célula para o lado horário da mira (de 1 à esquerda até 2 à direita de quem olha).
// Diagonal: o quadrado do canto, de 1 a `depth` células em cada eixo.
export function digCells(from: Position, step: Position, area: { width: number; depth: number }): Position[] {
  const cells: Position[] = [];
  if (step.x !== 0 && step.y !== 0) {
    for (let down = 1; down <= area.depth; down++) {
      for (let across = 1; across <= area.depth; across++) {
        cells.push({ x: from.x + step.x * across, y: from.y + step.y * down });
      }
    }
    return cells;
  }
  const right = { x: -step.y, y: step.x }; // direita de quem olha (o y cresce para baixo)
  const firstSide = -Math.floor((area.width - 1) / 2);
  for (let ahead = 1; ahead <= area.depth; ahead++) {
    for (let side = firstSide; side < firstSide + area.width; side++) {
      cells.push({ x: from.x + step.x * ahead + right.x * side, y: from.y + step.y * ahead + right.y * side });
    }
  }
  return cells;
}

// "broke": alguma parede quebrou · "cracked": bateu em parede, que só rachou ·
// "swung": golpe no ar (ou só a explosão, sem quebrar nada).
export type StrikeResult = "broke" | "cracked" | "swung";

// Golpe corpo a corpo na hora (Espaço). Segue até o alcance e para na primeira
// célula que não é caminho. Parede atingida leva o dano com a área do impacto.
// Rocha, bandeira, borda ou o fim do alcance só disparam a explosão (se houver)
// na última célula livre.
export function strike(cave: Cave, player: CavePlayer, weapon: Weapon, angle = angleForDirection(player.facing)): StrikeResult {
  if (weapon.digArea) return digStrike(cave, player, weapon, angle);
  if (weapon.dash) return dashStrike(cave, player, weapon, angle);
  let lastFree = player.position;
  const radians = (angle * Math.PI) / 180;
  const rayDirection = directionForAngle(angle);
  const visited = new Set<string>();
  for (let distance = 0.25; distance <= weapon.max_range; distance += 0.25) {
    const position = {
      x: Math.round(player.position.x + Math.cos(radians) * distance),
      y: Math.round(player.position.y + Math.sin(radians) * distance),
    };
    const key = `${position.x},${position.y}`;
    if (visited.has(key)) continue;
    visited.add(key);
    const cell = terrainAt(cave, position.x, position.y);
    if (isOpenGround(cell)) {
      // Inimigo no caminho do golpe leva o dano e segura o golpe (ASM-100).
      const enemy = enemyAt(cave, player, position);
      if (enemy) {
        damagePlayer(cave, player, enemy, playerDamageOf(weapon), { how: "weapon", weapon: weapon.name });
        return "swung";
      }
      lastFree = position;
      continue;
    }
    if (isBreakable(cell)) return breakArea(cave, player, position, rayDirection, weapon, true) > 0 ? "broke" : "cracked";
    break;
  }
  return breakArea(cave, player, lastFree, rayDirection, weapon, false) > 0 ? "broke" : "swung";
}

// Golpe de cavar (Picareta, be17): sem dash. Inimigo colado na mira leva o dano
// em jogador e o golpe para (sem quebrar parede). Senão quebra a área
// `digArea` à frente, dando no máximo `matterCap` pontos de matéria. Quebrar
// parede não fere ninguém.
function digStrike(cave: Cave, player: CavePlayer, weapon: Weapon, angle: number): StrikeResult {
  const step = snapStep(angle);
  player.facing = directionForAngle(angle);
  const ahead = { x: player.position.x + step.x, y: player.position.y + step.y };
  const enemy = enemyAt(cave, player, ahead);
  if (enemy) {
    damagePlayer(cave, player, enemy, playerDamageOf(weapon), { how: "weapon", weapon: weapon.name });
    return "swung";
  }
  const area = weapon.digArea ?? { width: 0, depth: 0 };
  return damageWalls(cave, player, digCells(player.position, step, area), weapon, weapon.matterCap) > 0 ? "broke" : "swung";
}

// Dash (Espada, be15): o boneco avança até `weapon.dash` células na direção da
// mira (8 direções, inclusive diagonal), parando antes de parede, rocha,
// bandeira ou jogador. Depois golpeia a faixa da frente (`dashWidth` células de
// largura, a da frente no meio): cada inimigo nela leva o dano em jogador; se
// não houver inimigo, a parede da frente leva o golpe de sempre.
function dashStrike(cave: Cave, player: CavePlayer, weapon: Weapon, angle: number): StrikeResult {
  const step = snapStep(angle);
  const direction = directionForAngle(angle);
  player.facing = direction;
  player.dashAngle = (Math.atan2(step.y, step.x) * 180) / Math.PI;
  slide(cave, player, step, weapon.dash ?? 0);
  player.dashes += 1;

  const ahead = { x: player.position.x + step.x, y: player.position.y + step.y };
  const sideways = { x: -step.y, y: step.x }; // perpendicular à direção do dash
  const reach = Math.floor((weapon.dashWidth ?? 1) / 2);
  let hitSomeone = false;
  for (let side = -reach; side <= reach; side++) {
    const cell = { x: ahead.x + sideways.x * side, y: ahead.y + sideways.y * side };
    const enemy = enemyAt(cave, player, cell);
    if (!enemy) continue;
    damagePlayer(cave, player, enemy, playerDamageOf(weapon), { how: "weapon", weapon: weapon.name });
    hitSomeone = true;
  }
  if (hitSomeone) return "swung";
  if (isBreakable(terrainAt(cave, ahead.x, ahead.y))) {
    return breakArea(cave, player, ahead, direction, weapon, true) > 0 ? "broke" : "cracked";
  }
  return "swung";
}
