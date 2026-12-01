import { maxHealthOf } from "@/app/game/armor";
import { emitSound } from "@/app/game/sound";
import { STARTING_PUNCH, type Cave, type CavePlayer, type HealHintView } from "@/app/types/cave";
import type { WeaponSlot } from "@/app/types/weapon";

// Poções de vida (be40): a poção na mão cura quem a bebe (clique) ou o aliado colado (F).
// A cura só cai depois do tempo de aplicação; até lá dá para andar, e ela é cancelada
// (sem gastar a poção) se a poção sair da mão, se alguém morrer ou se o aliado se afastar.

// "Perto" para curar um aliado: célula vizinha (inclusive na diagonal) ou a mesma (ASM-283).
const HEAL_REACH_CELLS = 1;

export type PotionResult = "started" | "full" | "busy" | "no-potion" | "no-ally";

// A poção que o jogador tem na mão (o espaço selecionado), se tiver.
function potionInHand(player: CavePlayer): WeaponSlot | undefined {
  const slot = player.slots[player.selectedSlot];
  return slot?.weapon.potion ? slot : undefined;
}

const isHurt = (player: CavePlayer) => player.health < maxHealthOf(player);

// Aliado ao alcance da cura: mesmo time, vivo, no mesmo andar e na célula vizinha (ou na mesma).
function canHealAlly(healer: CavePlayer, ally: CavePlayer): boolean {
  if (ally.id === healer.id || ally.team !== healer.team || ally.dead || ally.floor !== healer.floor) return false;
  const dx = Math.abs(ally.position.x - healer.position.x);
  const dy = Math.abs(ally.position.y - healer.position.y);
  return dx <= HEAL_REACH_CELLS && dy <= HEAL_REACH_CELLS;
}

// O aliado ferido mais perto que a poção alcança (ASM-285); empate fica com o de menor id.
export function allyToHeal(cave: Cave, healer: CavePlayer): CavePlayer | undefined {
  const distance = (other: CavePlayer) => Math.hypot(other.exact.x - healer.exact.x, other.exact.y - healer.exact.y);
  return [...cave.players.values()]
    .filter((ally) => canHealAlly(healer, ally) && isHurt(ally))
    .sort((a, b) => distance(a) - distance(b) || a.id.localeCompare(b.id))[0];
}

// Começa a aplicar a poção da mão em `target` (o próprio jogador ou um aliado).
// be43: as bolhas soam em quem está sendo curado enquanto a poção é aplicada.
function startHealing(cave: Cave, healer: CavePlayer, target: CavePlayer, slot: WeaponSlot, now: number): PotionResult {
  if (healer.healing) return "busy";
  healer.healing = { slot, targetId: target.id, endsAt: now + (slot.weapon.potion?.applyMs ?? 0) };
  healer.lastPunchAt = now;
  emitSound(cave, "cura-bolhas", target.exact);
  return "started";
}

// Clique com a poção na mão: bebe ela. Com a vida cheia, nada é gasto (aviso "Sua vida já está cheia").
export function drinkPotion(cave: Cave, player: CavePlayer, now: number): PotionResult {
  const slot = potionInHand(player);
  if (!slot) return "no-potion";
  if (!isHurt(player)) {
    cave.notices.push({ code: "HEALTH_FULL", playerId: player.id });
    return "full";
  }
  return startHealing(cave, player, player, slot, now);
}

// Tecla F com a poção na mão: cura o aliado ferido mais perto, se houver um colado.
export function healAlly(cave: Cave, player: CavePlayer, now: number): PotionResult {
  const slot = potionInHand(player);
  if (!slot) return "no-potion";
  if (player.dead || player.carrying || cave.winner) return "no-ally";
  const ally = allyToHeal(cave, player);
  if (!ally) return "no-ally";
  return startHealing(cave, player, ally, slot, now);
}

// Convite "Aperte F para curar {nome}": poção na mão e aliado ferido colado.
export function healHintView(cave: Cave, player: CavePlayer): HealHintView | undefined {
  if (player.dead || player.carrying || player.healing || !potionInHand(player)) return undefined;
  const ally = allyToHeal(cave, player);
  return ally && { username: ally.username };
}

// Ainda dá para terminar a aplicação? A poção continua na mão e o alvo continua vivo e perto.
function stillApplying(cave: Cave, healer: CavePlayer, target: CavePlayer | undefined, slot: WeaponSlot): boolean {
  if (healer.dead || !target || target.dead || healer.slots[healer.selectedSlot] !== slot) return false;
  return target.id === healer.id || canHealAlly(healer, target);
}

// A cada tique: termina as aplicações que chegaram ao fim (cura até o máximo, gasta a poção,
// bolhas e som no curado) e cancela as que não valem mais. Devolve true se algo mudou.
export function stepPotions(cave: Cave, now: number): boolean {
  let changed = false;
  for (const healer of cave.players.values()) {
    const healing = healer.healing;
    if (!healing) continue;
    const target = cave.players.get(healing.targetId);
    if (!stillApplying(cave, healer, target, healing.slot)) {
      healer.healing = undefined;
      changed = true;
      continue;
    }
    if (now < healing.endsAt || !target) continue;
    healer.healing = undefined;
    const amount = healing.slot.weapon.potion?.health ?? 0;
    target.health = Math.min(maxHealthOf(target), target.health + amount);
    target.heals = (target.heals ?? 0) + 1;
    healer.slots[healer.selectedSlot] = null;
    // Sem nada na mão, volta para o soco (como ao soltar um item).
    const punch = healer.slots.findIndex((slot) => slot?.weapon.name === STARTING_PUNCH.name);
    if (punch !== -1) healer.selectedSlot = punch;
    emitSound(cave, "cura-bolha-fim", target.exact);
    changed = true;
  }
  return changed;
}
