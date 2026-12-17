import { breakArea, damageWalls } from "@/app/game/area";
import { cornerWall } from "@/app/game/corner";
import { startDash } from "@/app/game/dash";
import { snapStep } from "@/app/game/slide";
import { emitSound } from "@/app/game/sound";
import { canBreakWith, isOpenGround } from "@/app/game/blocks";
import { damagePlayer, playerDamageOf } from "@/app/game/health";
import { BODY_HALF } from "@/app/game/body";
import { meleeTarget } from "@/app/game/melee-target";
import { angleForDirection, directionForAngle } from "@/app/game/grid";
import { terrainAt } from "@/app/game/structures";
import { STARTING_PUNCH, type Cave, type CavePlayer, type Position } from "@/app/types/cave";
import type { Weapon } from "@/app/types/weapon";

// Soco em bloco (be21): depois de acertar um bloco, o soco espera 300 ms — o
// mesmo intervalo da Picareta. Os dois quebram um bloco por golpe; a Picareta
// ganha no dano (o dobro).
// No ar ou em jogador o soco segue com os 100 ms dele, base do preço das armas.
export const PUNCH_BLOCK_COOLDOWN_MS = 300;

// O dash (golpe especial da Espada) ainda está na espera própria dele?
export function dashResting(player: CavePlayer, weapon: Weapon, now: number): boolean {
  return now - (player.lastDashAt ?? -Infinity) < (weapon.dashCooldown ?? 0);
}

export const isPunch = (weapon: Weapon) => weapon.name === STARTING_PUNCH.name;

// Ainda dentro da espera do soco em bloco?
export function punchBlockResting(player: CavePlayer, weapon: Weapon, now: number): boolean {
  return isPunch(weapon) && now - (player.punchBlockAt ?? -Infinity) < PUNCH_BLOCK_COOLDOWN_MS;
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

// Golpe corpo a corpo na hora (clique esquerdo ou Espaço). Armas com dash (Espada)
// só dão o dash no golpe especial (botão direito); sem ele, batem de perto. Segue até o alcance e para na primeira
// célula que não é caminho. Parede atingida leva o dano com a área do impacto.
// Rocha, bandeira, borda ou o fim do alcance só disparam a explosão (se houver)
// na última célula livre.
export function strike(cave: Cave, player: CavePlayer, weapon: Weapon, angle = angleForDirection(player.facing), now = 0, special = false): StrikeResult {
  if (weapon.digArea) return digStrike(cave, player, weapon, angle);
  if (weapon.dash && special) return dashStrike(cave, player, weapon, angle, now);
  // be35: o golpe normal da Espada (arma com dash) e do Machado (arma com giro) corta o ar, acertando ou não.
  if (weapon.dash || weapon.spin) emitSound(cave, "espada-corta-ar", player.exact);
  let lastFree = player.position;
  const radians = (angle * Math.PI) / 180;
  const rayDirection = directionForAngle(angle);
  // Inimigo na frente do golpe (pela posição real): leva o dano se nenhuma parede estiver no meio.
  const target = meleeTarget(cave, player, angle, weapon.max_range);
  // A espada alcança mais longe em jogador que em parede: bloco só até a célula ao lado.
  const wallReach = weapon.dash ? Math.min(weapon.max_range, 1.49) : weapon.max_range;
  const visited = new Set<string>();
  let blocked = false;
  for (let distance = 0.25; distance <= wallReach; distance += 0.25) {
    if (target && distance >= target.forward - BODY_HALF) return hitEnemy(cave, player, target.enemy, weapon);
    const along = {
      x: Math.round(player.position.x + Math.cos(radians) * distance),
      y: Math.round(player.position.y + Math.sin(radians) * distance),
    };
    // Na diagonal, quina fechada: o golpe bate na parede de lado, não no bloco escondido atrás.
    const position = cornerWall(cave, lastFree, along, angle) ?? along;
    const key = `${position.x},${position.y}`;
    if (visited.has(key)) continue;
    visited.add(key);
    const cell = terrainAt(cave, position.x, position.y);
    if (isOpenGround(cell)) {
      lastFree = position;
      continue;
    }
    // Bloco (parede ou construção) só quebra com o soco; a picareta cava em digStrike e o C4 explode.
    // A espada e as outras armas de perto param nele sem rachar nada.
    // O minério industrial só quebra com a picareta: o soco para nele sem rachar nada.
    if (canBreakWith(cell, weapon) && isPunch(weapon)) return breakArea(cave, player, position, rayDirection, weapon, true) > 0 ? "broke" : "cracked";
    blocked = true;
    break;
  }
  // O inimigo está além da célula ao lado (espada), mas ao alcance e sem parede no meio.
  if (target && !blocked) return hitEnemy(cave, player, target.enemy, weapon);
  if (!isPunch(weapon)) return "swung";
  return breakArea(cave, player, lastFree, rayDirection, weapon, false) > 0 ? "broke" : "swung";
}

// Dano do golpe no inimigo atingido; o golpe segura aí (não quebra bloco).
function hitEnemy(cave: Cave, player: CavePlayer, enemy: CavePlayer, weapon: Weapon): StrikeResult {
  damagePlayer(cave, player, enemy, playerDamageOf(weapon), { how: "weapon", weapon: weapon.name });
  return "swung";
}

// Golpe de cavar (Picareta, be17): sem dash. Inimigo colado na mira leva o dano
// em jogador e o golpe para (sem quebrar parede). Senão quebra a área
// `digArea` à frente, dando no máximo `matterCap` pontos de matéria. Quebrar
// parede não fere ninguém.
function digStrike(cave: Cave, player: CavePlayer, weapon: Weapon, angle: number): StrikeResult {
  const step = snapStep(angle);
  player.facing = directionForAngle(angle);
  const target = meleeTarget(cave, player, angle, weapon.max_range);
  if (target) return hitEnemy(cave, player, target.enemy, weapon);
  const area = weapon.digArea ?? { width: 0, depth: 0 };
  // Na quina fechada a picareta cava reto, para o lado da parede que a mira encosta (não atrás da quina).
  const corner = cornerWall(cave, player.position, { x: player.position.x + step.x, y: player.position.y + step.y }, angle);
  const dig = corner ? { x: corner.x - player.position.x, y: corner.y - player.position.y } : step;
  return damageWalls(cave, player, digCells(player.position, dig, area), weapon, weapon.matterCap) > 0 ? "broke" : "swung";
}

// Dash (Espada): começa o dash com duração (app/game/dash.ts, be22); o golpe
// acontece ao longo do caminho, nos próximos ticks.
function dashStrike(cave: Cave, player: CavePlayer, weapon: Weapon, angle: number, now: number): StrikeResult {
  player.lastDashAt = now;
  startDash(cave, player, weapon, angle, now);
  return "swung";
}
