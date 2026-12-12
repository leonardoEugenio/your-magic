import { createCave, removePlayer, spawnPlayer } from "@/app/game/cave";
import { setCell } from "@/app/game/grid";
import { SHOP_ITEMS } from "@/app/game/shop-catalog";
import { MAP_HEIGHT, MAP_WIDTH, type Cave, type CaveMap, type CavePlayer, type CellChar, type Position } from "@/app/types/cave";
import type { Team } from "@/app/types/room";
import type { ShopItemId } from "@/app/types/shop";

// O mundo de um passo do tutorial: uma caverna de verdade (mesmo motor da partida), lisa e aberta, com as
// duas casas. Quem assiste é o jogador "eu" (time vermelho), no meio da cena.

export const HOMES: Record<Team, Position> = { vermelho: { x: 30, y: 30 }, azul: { x: 60, y: 30 } };
// Meio do campo aberto, longe das casas.
export const FIELD: Position = { x: 110, y: 30 };

function openMap(): CaveMap {
  const cells = Array.from({ length: MAP_WIDTH * MAP_HEIGHT }, (_, i): CellChar => {
    const x = i % MAP_WIDTH;
    const y = Math.floor(i / MAP_WIDTH);
    return x === 0 || y === 0 || x === MAP_WIDTH - 1 || y === MAP_HEIGHT - 1 ? "X" : ".";
  });
  return { width: MAP_WIDTH, height: MAP_HEIGHT, cells, flags: { vermelho: { ...HOMES.vermelho }, azul: { ...HOMES.azul } } };
}

export type World = {
  cave: Cave;
  // Célula a `dx`, `dy` do centro da cena.
  at(dx: number, dy: number): Position;
  player(id: string): CavePlayer;
  // Põe (ou move) o jogador a `dx`, `dy` do centro.
  place(id: string, team: Team, dx: number, dy: number): CavePlayer;
  give(id: string, item: ShopItemId, slot?: number): void;
  block(dx: number, dy: number, char: CellChar): void;
};

export function createWorld(center: Position = FIELD): World {
  const cave = createCave(openMap(), 3);
  // Os espantalhos de teste não entram nas cenas.
  for (const id of [...cave.players.keys()]) removePlayer(cave, id);
  const at = (dx: number, dy: number) => ({ x: center.x + dx, y: center.y + dy });
  const player = (id: string) => cave.players.get(id)!;
  return {
    cave,
    at,
    player,
    place(id, team, dx, dy) {
      const found = cave.players.get(id) ?? spawnPlayer(cave, id, id === "eu" ? "Você" : id, team);
      found.position = at(dx, dy);
      found.exact = at(dx, dy);
      return found;
    },
    give(id, itemId, slot = 0) {
      const { weapon } = SHOP_ITEMS.find((item) => item.id === itemId)!;
      player(id).slots[slot] = { weapon, progress: weapon.price, ammo: weapon.ammo_capacity };
    },
    block(dx, dy, char) {
      const cell = at(dx, dy);
      setCell(cave.map, cell.y * cave.map.width + cell.x, char);
    },
  };
}
