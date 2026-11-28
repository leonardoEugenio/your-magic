import { breakArea } from "@/app/game/area";
import { damagePlayer, enemyAt, playerDamageOf } from "@/app/game/health";
import { angleForDirection, directionForAngle } from "@/app/game/grid";
import { terrainAt } from "@/app/game/structures";
import type { Cave, CavePlayer, Position } from "@/app/types/cave";
import { isReady, type Weapon } from "@/app/types/weapon";

// O golpe automático (andar contra a parede) é mais lento que o Espaço:
// espera o dobro do intervalo da arma desde o último golpe.
export const AUTO_HIT_COOLDOWN_FACTOR = 2;

export type AutoHitResult = "punched" | "too-soon" | "no-melee";

// Andar contra uma parede com uma arma corpo a corpo pronta bate na parede
// (e a área do impacto ou da explosão da arma, be08). Espaço vazio, arma em
// construção ou à distância não fazem nada aqui.
export function autoHit(cave: Cave, player: CavePlayer, target: Position, now: number): AutoHitResult {
  const slot = player.slots[player.selectedSlot];
  if (!slot || !isReady(slot) || slot.weapon.weapon_type !== "corpo_a_corpo") return "no-melee";
  if (now - player.lastPunchAt < slot.weapon.cooldown * AUTO_HIT_COOLDOWN_FACTOR) return "too-soon";

  player.lastPunchAt = now;
  player.punches += 1;
  breakArea(cave, player, target, player.facing, slot.weapon, true);
  return "punched";
}

// "broke": alguma parede quebrou · "cracked": bateu em parede, que só rachou ·
// "swung": golpe no ar (ou só a explosão, sem quebrar nada).
export type StrikeResult = "broke" | "cracked" | "swung";

// Golpe corpo a corpo na hora (Espaço). Segue até o alcance e para na primeira
// célula que não é caminho. Parede atingida leva o dano com a área do impacto.
// Rocha, bandeira, borda ou o fim do alcance só disparam a explosão (se houver)
// na última célula livre.
export function strike(cave: Cave, player: CavePlayer, weapon: Weapon, angle = angleForDirection(player.facing)): StrikeResult {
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
    if (cell === ".") {
      // Inimigo no caminho do golpe leva o dano e segura o golpe (ASM-100).
      const enemy = enemyAt(cave, player, position);
      if (enemy) {
        damagePlayer(cave, player, enemy, playerDamageOf(weapon));
        return "swung";
      }
      lastFree = position;
      continue;
    }
    if (cell === "#") return breakArea(cave, player, position, rayDirection, weapon, true) > 0 ? "broke" : "cracked";
    break;
  }
  return breakArea(cave, player, lastFree, rayDirection, weapon, false) > 0 ? "broke" : "swung";
}

function someoneAt(cave: Cave, position: Position): boolean {
  for (const other of cave.players.values()) {
    if (other.position.x === position.x && other.position.y === position.y) return true;
  }
  return false;
}

// As 8 direções do dash (be15): retas e diagonais, a cada 45°.
function dashStep(angle: number): Position {
  const snapped = (Math.round(angle / 45) * 45 * Math.PI) / 180;
  return { x: Math.round(Math.cos(snapped)), y: Math.round(Math.sin(snapped)) };
}

const isPath = (cave: Cave, x: number, y: number) => terrainAt(cave, x, y) === ".";

// Pode dar um passo de `from` para `from + step`: a célula de destino é
// caminho sem ninguém e, na diagonal, não passa espremido entre duas paredes.
function canDashTo(cave: Cave, from: Position, step: Position): boolean {
  const next = { x: from.x + step.x, y: from.y + step.y };
  if (!isPath(cave, next.x, next.y) || someoneAt(cave, next)) return false;
  const diagonal = step.x !== 0 && step.y !== 0;
  return !diagonal || isPath(cave, from.x + step.x, from.y) || isPath(cave, from.x, from.y + step.y);
}

// Dash (Espada e Picareta, be15): o boneco avança até `weapon.dash` células na
// direção da mira (8 direções, inclusive diagonal), parando antes de parede,
// rocha, bandeira ou jogador. Depois golpeia a célula da frente: inimigo leva
// o dano em jogador; parede leva o golpe de sempre (a Picareta quebra num golpe).
function dashStrike(cave: Cave, player: CavePlayer, weapon: Weapon, angle: number): StrikeResult {
  const step = dashStep(angle);
  const direction = directionForAngle(angle);
  player.facing = direction;
  player.dashAngle = (Math.atan2(step.y, step.x) * 180) / Math.PI;
  for (let moved = 0; moved < (weapon.dash ?? 0) && canDashTo(cave, player.position, step); moved++) {
    player.position = { x: player.position.x + step.x, y: player.position.y + step.y };
  }
  // Movimento livre (be15-canvas-fluido): o dash termina no centro da célula.
  player.exact = { ...player.position };
  player.dashes += 1;

  const ahead = { x: player.position.x + step.x, y: player.position.y + step.y };
  const enemy = enemyAt(cave, player, ahead);
  if (enemy) {
    damagePlayer(cave, player, enemy, playerDamageOf(weapon));
    return "swung";
  }
  if (terrainAt(cave, ahead.x, ahead.y) === "#") {
    return breakArea(cave, player, ahead, direction, weapon, true) > 0 ? "broke" : "cracked";
  }
  return "swung";
}
