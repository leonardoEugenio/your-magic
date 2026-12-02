import { isOpenGround } from "@/app/game/blocks";
import { giveItem, removeItem, type ItemRef } from "@/app/game/inventory";
import { terrainAt } from "@/app/game/structures";
import { type Cave, type CavePlayer, type GroundItem, type Position } from "@/app/types/cave";
import type { VisibleGroundItem } from "@/app/types/resources";

// Itens no chão: a tecla G larga o que está na mão (qualquer item, menos o soco) um pouco à
// frente. Quem passar por cima pega: vai para um atalho vazio da barra (1 a 9) e, com a barra
// cheia, para a mochila; com tudo cheio, não pega e o item fica. O item some sozinho depois de
// GROUND_ITEM_LIFE_MS, e o chão guarda no máximo GROUND_ITEM_MAX (o mais antigo cai primeiro).

export const GROUND_ITEM_LIFE_MS = 5 * 60_000;
export const GROUND_ITEM_MAX = 60;
// Distância (centro do boneco até o item) para pegar, em células.
const PICKUP_RADIUS = 0.7;
const DROP_DISTANCE = 0.5;
// Quem largou o item só pega de novo depois disto (senão pegaria na hora, parado em cima).
export const GROUND_ITEM_REPICK_MS = 1000;

let nextGroundItemId = 1;

// Onde o item cai: meio bloco à frente, se ali for chão livre, ou onde o boneco está.
function dropPlace(cave: Cave, player: CavePlayer): Position {
  const radians = (player.aimAngle * Math.PI) / 180;
  const ahead = { x: player.exact.x + Math.cos(radians) * DROP_DISTANCE, y: player.exact.y + Math.sin(radians) * DROP_DISTANCE };
  return isOpenGround(terrainAt(cave, Math.round(ahead.x), Math.round(ahead.y))) ? ahead : { ...player.exact };
}

// Tecla G: larga o item da mão. Devolve true se largou (mão vazia não larga nada, nem quem está
// carregando a bandeira, no telhado ou depois do fim da partida).
export function dropHeldItem(cave: Cave, player: CavePlayer, now: number): boolean {
  return discardItem(cave, player, { area: "barra", index: player.selectedSlot }, now);
}

// be45: "Jogar fora" no inventário: larga o item de qualquer espaço (barra, mochila ou armadura)
// como a tecla G, com as mesmas travas. Saindo da mão, o atalho fica vazio e vale o soco.
export function discardItem(cave: Cave, player: CavePlayer, from: ItemRef, now: number): boolean {
  if (player.dead || player.carrying || player.floor !== 0 || cave.winner) return false;
  const slot = removeItem(player, from);
  if (!slot) return false;
  cave.groundItems.push({ id: nextGroundItemId++, slot, at: dropPlace(cave, player), dropperId: player.id, pickableAt: now + GROUND_ITEM_REPICK_MS, expiresAt: now + GROUND_ITEM_LIFE_MS });
  if (cave.groundItems.length > GROUND_ITEM_MAX) cave.groundItems.shift();
  return true;
}

// Quem pode pegar o item agora: vivo, no chão, sem bandeira na mão, perto e com lugar.
function canPick(player: CavePlayer, item: GroundItem, now: number): boolean {
  if (player.dead || player.carrying || player.floor !== 0) return false;
  if (player.id === item.dropperId && now < item.pickableAt) return false;
  return Math.hypot(player.exact.x - item.at.x, player.exact.y - item.at.y) <= PICKUP_RADIUS;
}

// A cada tique: apaga o que expirou e entrega o que alguém pisou. Devolve true se mudou algo.
export function stepGroundItems(cave: Cave, now: number): boolean {
  if (cave.groundItems.length === 0) return false;
  const before = cave.groundItems.length;
  cave.groundItems = cave.groundItems.filter((item) => {
    if (now >= item.expiresAt) return false;
    for (const player of cave.players.values()) {
      if (canPick(player, item, now) && giveItem(player, item.slot)) return false;
    }
    return true;
  });
  return cave.groundItems.length !== before;
}

// Os itens do chão em células que o jogador enxerga (coordenadas da view).
export function groundItemsView(cave: Cave, originX: number, originY: number, seen: (cell: Position) => boolean): VisibleGroundItem[] {
  const items: VisibleGroundItem[] = [];
  for (const { id, slot, at } of cave.groundItems) {
    const cell = { x: Math.round(at.x) - originX, y: Math.round(at.y) - originY };
    if (seen(cell)) items.push({ id, x: at.x - originX, y: at.y - originY, name: slot.weapon.name, weaponType: slot.weapon.weapon_type });
  }
  return items;
}
