import { capHealth } from "@/app/game/armor";
import { BACKPACK_SIZE, placeItem, type ItemRef } from "@/app/game/inventory";
import { SLOT_COUNT, type Cave, type CavePlayer, type Grave } from "@/app/types/cave";
import type { WeaponSlot } from "@/app/types/weapon";

// be54: a lápide. Ao morrer, o que a regra da sala manda perder (be56, app/types/loot.ts) fica numa lápide
// onde o jogador caiu: itens da barra, da mochila e a armadura e, se a regra pedir, parte dos materiais e do
// material industrial. Ele renasce com o que sobrou. Qualquer jogador perto aperta F e, depois de 3 s ainda
// perto, leva os materiais e abre o painel da lápide no inventário, de onde tira os itens um por um
// (arrastando). A lápide some 1 minuto depois de cair, e o mapa guarda no máximo 10 (a mais antiga sai primeiro).

export const GRAVE_LIFE_MS = 60_000;
export const GRAVE_MAX = 10;
export const LOOT_MS = 3_000;
// Distância do centro do boneco ao centro da lápide para saquear, em células (ASM-369).
export const LOOT_REACH = 1.5;

let nextGraveId = 1;

const emptySpaces = (size: number) => Array<WeaponSlot | null>(size).fill(null);

// Passa para a lápide `percent`% dos itens do jogador (arredondado para o inteiro mais próximo, 0,5 sobe),
// sorteados entre barra, mochila e armadura. Cada item fica na lápide no mesmo espaço em que estava.
function buryItems(cave: Cave, player: CavePlayer, grave: Grave, percent: number): void {
  const carried: ItemRef[] = [
    ...player.slots.flatMap((slot, index) => (slot ? [{ area: "barra" as const, index }] : [])),
    ...player.backpack.flatMap((slot, index) => (slot ? [{ area: "mochila" as const, index }] : [])),
    ...(player.armor ? [{ area: "armadura" as const, index: 0 }] : []),
  ];
  const random = cave.random ?? Math.random;
  for (let left = Math.round((carried.length * percent) / 100); left > 0; left--) {
    const [{ area, index }] = carried.splice(Math.floor(random() * carried.length), 1);
    if (area === "barra") {
      grave.slots[index] = player.slots[index];
      player.slots[index] = null;
    } else if (area === "mochila") {
      grave.backpack[index] = player.backpack[index];
      player.backpack[index] = null;
    } else {
      grave.armor = player.armor;
      player.armor = null;
    }
  }
}

// Morreu: o que a regra da sala manda perder vai para a lápide. Sem saque não há lápide.
export function buryPlayer(cave: Cave, player: CavePlayer, now: number): void {
  const rule = cave.lootRule;
  if (rule.mode === "sem-saque") return;
  const grave: Grave = {
    id: nextGraveId++,
    at: { ...player.exact },
    ownerId: player.id,
    ownerName: player.username,
    slots: emptySpaces(SLOT_COUNT),
    backpack: emptySpaces(BACKPACK_SIZE),
    armor: null,
    points: 0,
    industrial: 0,
    expiresAt: now + GRAVE_LIFE_MS,
  };
  buryItems(cave, player, grave, rule.mode === "completo" ? 100 : rule.percent);
  if (rule.loseMaterials) {
    // No saque completo vai metade dos materiais; no parcial, a mesma porcentagem dos itens.
    const percent = rule.mode === "completo" ? 50 : rule.percent;
    grave.points = Math.floor((player.points * percent) / 100);
    grave.industrial = Math.floor((player.industrial * percent) / 100);
    player.points -= grave.points;
    player.industrial -= grave.industrial;
  }
  // Sem a armadura, a vida máxima volta ao normal.
  capHealth(player);
  cave.graves.push(grave);
  if (cave.graves.length > GRAVE_MAX) cave.graves.shift();
}

// Ainda há algo para levar: materiais ou algum item.
function hasLoot(grave: Grave): boolean {
  return grave.points > 0 || grave.industrial > 0 || grave.armor !== null || grave.slots.some(Boolean) || grave.backpack.some(Boolean);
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
    player.industrial += grave.industrial;
    grave.points = 0;
    grave.industrial = 0;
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
