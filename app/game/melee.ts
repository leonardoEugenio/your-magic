import { breakArea } from "@/app/game/area";
import { cellAt, stepFrom } from "@/app/game/grid";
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
export function strike(cave: Cave, player: CavePlayer, weapon: Weapon): StrikeResult {
  let lastFree = player.position;
  for (let distance = 1; distance <= weapon.max_range; distance++) {
    const position = stepFrom(player.position, player.facing, distance);
    const cell = cellAt(cave.map, position.x, position.y);
    if (cell === ".") {
      lastFree = position;
      continue;
    }
    if (cell === "#") return breakArea(cave, player, position, player.facing, weapon, true) > 0 ? "broke" : "cracked";
    break;
  }
  return breakArea(cave, player, lastFree, player.facing, weapon, false) > 0 ? "broke" : "swung";
}
