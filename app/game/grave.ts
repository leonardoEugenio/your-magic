import { capHealth } from "@/app/game/armor";
import { BACKPACK_SIZE, placeItem, type ItemRef } from "@/app/game/inventory";
import { SLOT_COUNT, type Cave, type CavePlayer, type Grave } from "@/app/types/cave";
import type { WeaponSlot } from "@/app/types/weapon";

// be54: a lápide. Ao morrer, a barra, a mochila, a armadura e metade dos materiais do jogador ficam numa lápide
// onde ele caiu; ele renasce só com o soco. Qualquer jogador perto aperta F e, depois de 3 s ainda perto,
// leva os materiais e abre o painel da lápide no inventário, de onde tira os itens um por um (arrastando).
// A lápide some 1 minuto depois de cair, e o mapa guarda no máximo 10 (a mais antiga sai primeiro).

export const GRAVE_LIFE_MS = 60_000;
export const GRAVE_MAX = 10;
export const LOOT_MS = 3_000;
// Distância do centro do boneco ao centro da lápide para saquear, em células (ASM-369).
export const LOOT_REACH = 1.5;

let nextGraveId = 1;

// Morreu: tudo o que ele leva no inventário e metade dos materiais (arredondada para baixo) vão para a lápide.
export function buryPlayer(cave: Cave, player: CavePlayer, now: number): Grave {
  const points = Math.floor(player.points / 2);
  const grave: Grave = {
    id: nextGraveId++,
    at: { ...player.exact },
    ownerId: player.id,
    ownerName: player.username,
    slots: player.slots,
    backpack: player.backpack,
    armor: player.armor,
    points,
    expiresAt: now + GRAVE_LIFE_MS,
  };
  player.points -= points;
  player.slots = Array<WeaponSlot | null>(SLOT_COUNT).fill(null);
  player.backpack = Array<WeaponSlot | null>(BACKPACK_SIZE).fill(null);
  player.armor = null;
  player.aiming = false;
  player.drawingSince = undefined;
  player.spinning = undefined;
  capHealth(player);
  cave.graves.push(grave);
  if (cave.graves.length > GRAVE_MAX) cave.graves.shift();
  return grave;
}

// Ainda há algo para levar: materiais ou algum item.
function hasLoot(grave: Grave): boolean {
  return grave.points > 0 || grave.armor !== null || grave.slots.some(Boolean) || grave.backpack.some(Boolean);
}

function canReach(player: CavePlayer, grave: Grave): boolean {
  if (player.dead || player.carrying || player.floor !== 0) return false;
  return Math.hypot(player.exact.x - grave.at.x, player.exact.y - grave.at.y) <= LOOT_REACH;
}

// A lápide com algo dentro mais perto do jogador, ao alcance do saque.
export function graveInReach(cave: Cave, player: CavePlayer): Grave | undefined {
  const distance = (grave: Grave) => Math.hypot(player.exact.x - grave.at.x, player.exact.y - grave.at.y);
  return cave.graves.filter((grave) => hasLoot(grave) && canReach(player, grave)).sort((a, b) => distance(a) - distance(b))[0];
}

// A lápide que o jogador terminou de saquear e que ainda está ao alcance (o painel do inventário mostra ela).
export function openGrave(cave: Cave, player: CavePlayer): Grave | undefined {
  const looting = player.looting;
  if (!looting?.done) return undefined;
  const grave = cave.graves.find((candidate) => candidate.id === looting.graveId);
  return grave && canReach(player, grave) ? grave : undefined;
}

// Tecla F perto de uma lápide: começa os 3 s de saque. Devolve true se começou.
export function startLooting(cave: Cave, player: CavePlayer, now: number): boolean {
  if (cave.winner) return false;
  const grave = graveInReach(cave, player);
  if (!grave || player.looting?.graveId === grave.id) return false;
  player.looting = { graveId: grave.id, endsAt: now + LOOT_MS, done: false };
  return true;
}

// A cada tique: apaga as lápides de mais de 1 minuto, cancela o saque de quem se afastou (ou morreu, ou pegou
// a bandeira, ou cuja lápide sumiu) e entrega os materiais a quem completou os 3 s. Devolve true se mudou algo.
export function stepGraves(cave: Cave, now: number): boolean {
  const before = cave.graves.length;
  cave.graves = cave.graves.filter((grave) => now < grave.expiresAt);
  let changed = cave.graves.length !== before;
  for (const player of cave.players.values()) {
    const looting = player.looting;
    if (!looting) continue;
    const grave = cave.graves.find((candidate) => candidate.id === looting.graveId);
    if (!grave || !canReach(player, grave)) {
      player.looting = undefined;
      changed = true;
      continue;
    }
    if (looting.done || now < looting.endsAt) continue;
    looting.done = true;
    player.points += grave.points;
    grave.points = 0;
    changed = true;
  }
  return changed;
}

function graveList(grave: Grave, area: ItemRef["area"]): (WeaponSlot | null)[] | null {
  if (area === "barra") return grave.slots;
  if (area === "mochila") return grave.backpack;
  return null;
}

// Tira um item da lápide (`from`) para um espaço vazio do próprio inventário (`to`). Só quem completou o
// saque dessa lápide e continua perto. Devolve true se o item mudou de dono.
export function lootItem(cave: Cave, player: CavePlayer, graveId: number, from: ItemRef, to: ItemRef): boolean {
  const grave = openGrave(cave, player);
  if (!grave || grave.id !== graveId) return false;
  const list = graveList(grave, from.area);
  const armor = from.index === 0 ? grave.armor : null;
  const slot = list ? list[from.index] : armor;
  if (!slot || !placeItem(player, to, slot)) return false;
  if (list) list[from.index] = null;
  else grave.armor = null;
  return true;
}
