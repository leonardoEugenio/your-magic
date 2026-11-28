import type { Cave, CavePlayer } from "@/app/types/cave";
import { isReady, type SlotStatus, type Weapon } from "@/app/types/weapon";

export type ForgeOutcome = { slot: number; status: SlotStatus };

// Uma arma em construção por vez (be08): enquanto houver uma, não se cria outra.
export function hasPendingWeapon(player: CavePlayer): boolean {
  return player.slots.some((slot) => slot !== null && !isReady(slot));
}

// Primeiro espaço vazio da barra (0 a 8), ou -1 se estiverem todos ocupados.
export function freeSlot(player: CavePlayer): number {
  return player.slots.findIndex((slot) => slot === null);
}

// Arma pronta: vai para a mão e conta para o brilho roxo.
function finish(player: CavePlayer, slot: number) {
  player.selectedSlot = slot;
  player.forges += 1;
}

// Põe a arma criada no primeiro espaço vazio. Os pontos de matéria que o
// jogador tem vão para ela até o preço. Se bastarem, ela fica pronta na hora,
// senão fica em construção. Devolve null se a barra estiver cheia.
export function addForgedWeapon(cave: Cave, id: string, weapon: Weapon): ForgeOutcome | null {
  const player = cave.players.get(id);
  if (!player) return null;
  const slot = freeSlot(player);
  if (slot === -1 || hasPendingWeapon(player)) return null;

  const paid = Math.min(player.points, weapon.price);
  player.points -= paid;
  // A arma nasce carregada (só as de distância usam munição).
  player.slots[slot] = { weapon, progress: paid, ammo: weapon.ammo_capacity };

  if (paid < weapon.price) return { slot, status: "construindo" };
  finish(player, slot);
  return { slot, status: "pronta" };
}

// Um ponto de matéria ganho (parede quebrada) enche a arma em construção.
// Sem nenhuma em construção, ele vai para o saldo.
export function gainMatter(player: CavePlayer): void {
  const index = player.slots.findIndex((slot) => slot !== null && !isReady(slot));
  const pending = index === -1 ? null : player.slots[index];
  if (!pending) {
    player.points += 1;
    return;
  }
  pending.progress += 1;
  if (isReady(pending)) finish(player, index);
}
