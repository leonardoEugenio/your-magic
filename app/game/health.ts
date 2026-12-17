import { armoredDamage, maxHealthOf, wearArmor, wornArmor, type HitKind } from "@/app/game/armor";
import { cheatOn } from "@/app/game/cheats";
import { findSpawn } from "@/app/game/spawn";
import { type Cave, type CavePlayer, type DeathCause, type DeathView, type Position } from "@/app/types/cave";
import type { Weapon } from "@/app/types/weapon";
import { countDeath } from "@/app/game/roster";
import { DUMMY_REVIVE_MS } from "@/app/game/dummy";
import { buryPlayer } from "@/app/game/grave";

// Tempo na lápide antes de poder renascer.
export const RESPAWN_MS = 20_000;
// O pedido de renascer pode chegar um pouco antes por causa da rede.
const RESPAWN_GRACE_MS = 300;

export type DamageResult = "hurt" | "died" | "ally";

// C4 e mina são explosão; arma é golpe (o tiro avisa que é projétil).
const hitKindOf = (cause: DeathCause): HitKind => (cause.how === "weapon" ? "golpe" : "explosao");

// Dano que a arma tira de um jogador: o da loja (`playerDamage`) ou, sem ele, o `damage`.
export function playerDamageOf(weapon: Weapon): number {
  return weapon.playerDamage ?? weapon.damage;
}

// Jogador do time adversário de `attacker` parado em `position` (se houver).
export function enemyAt(cave: Cave, attacker: CavePlayer | undefined, position: Position): CavePlayer | undefined {
  for (const player of cave.players.values()) {
    if (player.dead || player.position.x !== position.x || player.position.y !== position.y) continue;
    if (attacker && (player.id === attacker.id || player.team === attacker.team)) continue;
    return player;
  }
  return undefined;
}

// Tira `amount` da vida de `target`. Aliado (e o próprio atacante) não leva
// dano, e quem já está morto não leva mais. A armadura vestida (be37) tira a
// resistência do tipo (`kind`; C4 e mina são explosão) e a absorção, e gasta a
// durabilidade com o que segurou. Vida zerada: o jogador morre e fica
// parado onde caiu (lápide) até renascer, com `cause` dizendo como morreu. be54: o que a regra da sala
// manda perder (be56) fica na lápide (app/game/grave.ts).
export function damagePlayer(cave: Cave, attacker: CavePlayer | undefined, target: CavePlayer, amount: number, cause: DeathCause, kind: HitKind = hitKindOf(cause)): DamageResult {
  if (target.dead) return "died";
  if (attacker && (attacker.id === target.id || attacker.team === target.team)) return "ally";
  // be22/be29: acertou um inimigo com qualquer arma: a tela de quem atacou toca o som de acerto (ASM-191).
  if (attacker) attacker.hitsLanded = (attacker.hitsLanded ?? 0) + 1;
  // Cheats de teste: vida infinita de quem é atingido, golpe que mata de quem ataca.
  if (cheatOn(target, "godMode")) return "hurt";
  if (cheatOn(attacker, "oneHitKill")) amount = Infinity;
  const armored = armoredDamage(amount, kind, wornArmor(target));
  wearArmor(target, amount - armored);
  amount = armored;
  // be61: dano recente segura a cura da estação (app/game/healing-station.ts marca o relógio).
  target.hurt = true;
  // Descarta resíduo de ponto flutuante (100 − 33,4 × 3 não fica em 1e-14).
  target.health = Number(Math.max(0, target.health - amount).toFixed(6));
  if (target.health > 0) return "hurt";

  // be47: o espantalho volta sozinho em DUMMY_REVIVE_MS e não conta no placar.
  const now = Date.now();
  target.dead = { cause, killer: attacker?.username, until: now + (target.dummy ? DUMMY_REVIVE_MS : RESPAWN_MS) };
  target.looting = undefined;
  // Morto não mira, não puxa a corda do arco nem gira o machado (mesmo ficando com os itens).
  target.aiming = false;
  target.drawingSince = undefined;
  target.spinning = undefined;
  if (target.dummy) return "died";
  countDeath(target, attacker);
  // be54: o que a regra da sala manda perder fica na lápide onde caiu.
  buryPlayer(cave, target, now);
  // Cheat de teste: renasce na hora, sem esperar a lápide.
  if (cheatOn(target, "autoRespawn")) respawnPlayer(cave, target, Infinity);
  return "died";
}

// Renasce na base do time com a vida cheia e com o que não ficou na lápide (be56: depende da regra da sala).
// A munição sempre continua com ele.
// Só vale depois do tempo na lápide. Devolve true se renasceu.
export function respawnPlayer(cave: Cave, player: CavePlayer, now = Date.now()): boolean {
  if (!player.dead || now < player.dead.until - RESPAWN_GRACE_MS) return false;
  player.dead = undefined;
  player.health = maxHealthOf(player);
  player.position = findSpawn(cave, player.team, player.id);
  player.exact = { ...player.position };
  player.floor = 0;
  player.stairsLocked = false;
  return true;
}

// O que a tela de morte mostra (só para quem está morto).
export function deathView(player: CavePlayer, now = Date.now()): DeathView | undefined {
  const { dead } = player;
  return dead && { ...dead.cause, killer: dead.killer, remainingMs: Math.max(0, dead.until - now) };
}
