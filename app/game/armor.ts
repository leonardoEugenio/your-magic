import { MAX_HEALTH, type CavePlayer } from "@/app/types/cave";
import type { ArmorStats } from "@/app/types/weapon";

// Armaduras (be37): as contas que a armadura vestida (o espaço de armadura do
// inventário) faz no dano, na velocidade, na vida máxima e no empurrão. Armadura
// na mochila não vale nada. Funções puras: o servidor decide com elas.

// Tipo do dano: tiro (bala, flecha, chumbo), explosão (C4 e mina) ou golpe (o resto).
export type HitKind = "golpe" | "projetil" | "explosao";

const fraction = (percent: number) => Math.min(1, Math.max(0, percent / 100));

// A armadura vestida, se houver.
export function wornArmor(player: CavePlayer): ArmorStats | undefined {
  return player.armor?.weapon.armor;
}

// Vida máxima: 100 + a vida extra da armadura vestida.
export function maxHealthOf(player: CavePlayer): number {
  return MAX_HEALTH + (wornArmor(player)?.extraHealth ?? 0);
}

// Quanto do passo normal o jogador anda (−5% = 0,95).
export function armorSpeedFactor(armor: ArmorStats | undefined): number {
  return Math.max(0, 1 + (armor?.speed ?? 0) / 100);
}

// Dano depois da armadura: tira a resistência do tipo e depois a absorção (ASM-242).
export function armoredDamage(amount: number, kind: HitKind, armor: ArmorStats | undefined): number {
  if (!armor || !Number.isFinite(amount)) return amount;
  const resistance = kind === "projetil" ? armor.projectileResistance : kind === "explosao" ? armor.explosionResistance : 0;
  return amount * (1 - fraction(resistance)) * (1 - fraction(armor.absorption));
}

// Células do empurrão depois da resistência (arredondadas, ASM-249).
export function resistedPushCells(cells: number, armor: ArmorStats | undefined): number {
  return Math.round(cells * (1 - fraction(armor?.knockbackResistance ?? 0)));
}

// A armadura segurou `absorbed` de dano: gasta a durabilidade dela e, zerada, ela
// quebra (o espaço de armadura fica vazio). Sem durabilidade, não gasta nada.
export function wearArmor(player: CavePlayer, absorbed: number): void {
  const worn = player.armor;
  if (!worn || worn.durability === undefined || absorbed <= 0) return;
  worn.durability = Math.max(0, worn.durability - absorbed);
  if (worn.durability > 0) return;
  player.armor = null;
  capHealth(player);
}

// Vida acima do máximo (tirou ou quebrou a armadura com vida extra) cai para o máximo.
export function capHealth(player: CavePlayer): void {
  player.health = Math.min(player.health, maxHealthOf(player));
}
