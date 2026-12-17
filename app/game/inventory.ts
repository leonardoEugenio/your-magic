import { capHealth } from "@/app/game/armor";
import { punchSlot, type CavePlayer } from "@/app/types/cave";
import type { WeaponSlot } from "@/app/types/weapon";

// Inventário (tecla Tab): a barra de atalhos (1 a 9, o que vai na mão), a mochila
// de 27 espaços (3 fileiras de 9, como no Minecraft) e um espaço de armadura.
// Quem move os itens é o servidor; a tela só pede.
export const BACKPACK_SIZE = 27;
export const ITEM_AREAS = ["barra", "mochila", "armadura"] as const;
export type ItemArea = (typeof ITEM_AREAS)[number];
export type ItemRef = { area: ItemArea; index: number };

function list(player: CavePlayer, area: ItemArea): (WeaponSlot | null)[] | null {
  if (area === "barra") return player.slots;
  if (area === "mochila") return player.backpack;
  return null;
}

function read(player: CavePlayer, ref: ItemRef): WeaponSlot | null | undefined {
  if (ref.area === "armadura") return ref.index === 0 ? player.armor : undefined;
  const items = list(player, ref.area);
  return items && ref.index >= 0 && ref.index < items.length ? items[ref.index] : undefined;
}

function write(player: CavePlayer, ref: ItemRef, slot: WeaponSlot | null): void {
  if (ref.area === "armadura") player.armor = slot;
  else list(player, ref.area)![ref.index] = slot;
}

// O que o jogador tem na mão: o item do atalho selecionado ou, com o atalho vazio, o soco (como no
// Minecraft). O soco não é um item: não ocupa atalho, não se larga nem se guarda.
export function heldSlot(player: CavePlayer): WeaponSlot {
  return player.slots[player.selectedSlot] ?? punchSlot();
}

// O item pode ficar neste lugar? O espaço de armadura só aceita armadura, e a armadura fica nele ou guardada na mochila (nunca na barra).
function fits(slot: WeaponSlot | null, area: ItemArea): boolean {
  if (!slot) return true;
  if (slot.weapon.armor) return area !== "barra";
  return area !== "armadura";
}

// A arma da mão mudou: a mira, a corda do arco e o giro do machado acabam.
function letGo(player: CavePlayer): void {
  player.aiming = false;
  player.drawingSince = undefined;
  player.spinning = undefined;
}

// Troca o que está em `from` com o que está em `to` (arrastar e soltar). Devolve true se mudou.
export function moveItem(player: CavePlayer, from: ItemRef, to: ItemRef): boolean {
  const moving = read(player, from);
  const target = read(player, to);
  if (moving === undefined || target === undefined || moving === null) return false;
  if (from.area === to.area && from.index === to.index) return false;
  if (!fits(moving, to.area) || !fits(target, from.area)) return false;
  const inHand = player.slots[player.selectedSlot];
  write(player, to, moving);
  write(player, from, target);
  if (player.slots[player.selectedSlot] !== inHand) letGo(player);
  // Tirou (ou trocou) a armadura: a vida extra que sobrar acima do máximo some (ASM-245).
  capHealth(player);
  return true;
}

// O item de um espaço (null se vazio ou se o espaço não existe).
export function itemAt(player: CavePlayer, ref: ItemRef): WeaponSlot | null {
  return read(player, ref) ?? null;
}

// be45: tira o item de um espaço (vender ou jogar fora) e o devolve. Saindo da mão, o atalho fica
// vazio (vale o soco) e a mira acaba; saindo a armadura, a vida extra some. Espaço vazio: null.
export function removeItem(player: CavePlayer, ref: ItemRef): WeaponSlot | null {
  const slot = itemAt(player, ref);
  if (!slot) return null;
  const inHand = player.slots[player.selectedSlot];
  write(player, ref, null);
  if (player.slots[player.selectedSlot] !== inHand) letGo(player);
  capHealth(player);
  return slot;
}

// be54: põe um item que veio de fora (a lápide) num espaço VAZIO onde ele cabe. Devolve false se não coube.
export function placeItem(player: CavePlayer, to: ItemRef, slot: WeaponSlot): boolean {
  if (read(player, to) !== null || !fits(slot, to.area)) return false;
  write(player, to, slot);
  return true;
}

// Primeiro espaço vazio da barra (0 a 8), ou -1 se estiverem todos ocupados.
export function freeSlot(player: CavePlayer): number {
  return player.slots.findIndex((slot) => slot === null);
}

// Primeiro espaço vazio da mochila (-1 se cheia).
export function freeBackpackSlot(player: CavePlayer): number {
  return player.backpack.findIndex((slot) => slot === null);
}

// Botão direito num item: da mochila vai para o primeiro espaço vazio da barra (a
// armadura, para o espaço de armadura), e da barra (ou da armadura) para o primeiro da mochila. Devolve true se mudou.
export function quickMove(player: CavePlayer, from: ItemRef): boolean {
  // Armadura na mochila: veste (troca com a que estiver vestida).
  if (from.area === "mochila" && read(player, from)?.weapon.armor) return moveItem(player, from, { area: "armadura", index: 0 });
  const toArea: ItemArea = from.area === "mochila" ? "barra" : "mochila";
  const index = (list(player, toArea) ?? []).findIndex((slot) => slot === null);
  return index !== -1 && moveItem(player, from, { area: toArea, index });
}

// Entrega um item que o jogador pegou do chão: primeiro um atalho vazio da barra (1 a 9) e, com a
// barra cheia, a mochila. A armadura só vai para a mochila. Devolve false se não há lugar (nada muda).
export function giveItem(player: CavePlayer, slot: WeaponSlot): boolean {
  const bar = slot.weapon.armor ? -1 : player.slots.findIndex((candidate) => candidate === null);
  if (bar !== -1) {
    player.slots[bar] = slot;
    return true;
  }
  const bag = freeBackpackSlot(player);
  if (bag === -1) return false;
  player.backpack[bag] = slot;
  return true;
}
