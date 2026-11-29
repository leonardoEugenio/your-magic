import { cheatOn } from "@/app/game/cheats";
import { findSpawn } from "@/app/game/spawn";
import { MAX_HEALTH, type Cave, type CavePlayer, type Position } from "@/app/types/cave";
import type { Weapon } from "@/app/types/weapon";

export type DamageResult = "hurt" | "died" | "ally";

// Dano que a arma tira de um jogador: o da loja (`playerDamage`) ou, sem ele, o `damage`.
export function playerDamageOf(weapon: Weapon): number {
  return weapon.playerDamage ?? weapon.damage;
}

// Jogador do time adversário de `attacker` parado em `position` (se houver).
export function enemyAt(cave: Cave, attacker: CavePlayer | undefined, position: Position): CavePlayer | undefined {
  for (const player of cave.players.values()) {
    if (player.position.x !== position.x || player.position.y !== position.y) continue;
    if (attacker && (player.id === attacker.id || player.team === attacker.team)) continue;
    return player;
  }
  return undefined;
}

// Tira `amount` da vida de `target`. Aliado (e o próprio atacante) não leva
// dano. Vida zerada: renasce na hora na base do time com a vida cheia,
// mantendo armas e pontos de matéria.
export function damagePlayer(cave: Cave, attacker: CavePlayer | undefined, target: CavePlayer, amount: number): DamageResult {
  if (attacker && (attacker.id === target.id || attacker.team === target.team)) return "ally";
  // Cheats de teste: vida infinita de quem é atingido, golpe que mata de quem ataca.
  if (cheatOn(target, "godMode")) return "hurt";
  if (cheatOn(attacker, "oneHitKill")) amount = Infinity;
  // Descarta resíduo de ponto flutuante (100 − 33,4 × 3 não fica em 1e-14).
  target.health = Number(Math.max(0, target.health - amount).toFixed(6));
  if (target.health > 0) return "hurt";

  target.health = MAX_HEALTH;
  target.position = findSpawn(cave, target.team, target.id);
  target.exact = { ...target.position };
  target.floor = 0;
  target.stairsLocked = false;
  return "died";
}
