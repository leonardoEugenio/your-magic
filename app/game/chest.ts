import type { Cave, CavePlayer, Position } from "@/app/types/cave";
import {
  emptyAmmo,
  type AmmoKind,
  type Chest,
  type ChestView,
  type ResourceId,
  type Stock,
  type TransferAmount,
  type TransferDirection,
} from "@/app/types/resources";
import type { Team } from "@/app/types/room";
import { inBuildArea } from "@/app/types/structure";

// Baú da base: nasce dentro da casa de cada time e guarda os materiais, o material industrial
// e as munições da base. Os materiais dele pagam toda construção do time (nunca os do jogador),
// e as munições recarregam as defesas (a torreta). O servidor decide tudo.

// Até onde o jogador alcança o baú para abrir (F) e mexer nele, do centro do boneco ao centro do baú.
export const CHEST_REACH = 2.5;

export function newChest(at: Position): Chest {
  return { at: { ...at }, points: 0, industrial: 0, ammoStock: emptyAmmo() };
}

// Os dois baús, ainda sem lugar: buildHouses põe cada um na casa do time dele.
export function newChests(): Record<Team, Chest> {
  return { vermelho: newChest({ x: 0, y: 0 }), azul: newChest({ x: 0, y: 0 }) };
}

// A munição de cada recurso "municao-*".
const AMMO_OF: Partial<Record<ResourceId, AmmoKind>> = { "municao-leve": "leve", "municao-media": "media", "municao-pesada": "pesada" };

export function stockAmount(stock: Stock, id: ResourceId): number {
  if (id === "materiais") return stock.points;
  if (id === "industrial") return stock.industrial;
  return stock.ammoStock[AMMO_OF[id]!];
}

function setStockAmount(stock: Stock, id: ResourceId, value: number): void {
  if (id === "materiais") stock.points = value;
  else if (id === "industrial") stock.industrial = value;
  else stock.ammoStock[AMMO_OF[id]!] = value;
}

// O jogador está vivo, no chão e perto do baú do time dele?
export function nearOwnChest(cave: Cave, player: CavePlayer): boolean {
  if (player.dead || player.floor !== 0) return false;
  const { at } = cave.chests[player.team];
  return Math.hypot(at.x - player.exact.x, at.y - player.exact.y) <= CHEST_REACH;
}

// Quanto passar: um, a metade (arredondada para cima) ou tudo o que há na origem.
function wantedAmount(have: number, amount: TransferAmount): number {
  if (amount === "all") return have;
  if (amount === "half") return Math.ceil(have / 2);
  return Math.min(1, have);
}

// "moved": passou · "nothing": não havia nada do recurso na origem · "far": longe do baú.
export type TransferResult = "moved" | "nothing" | "far" | "unknown-player";

// Passa um recurso do jogador para o baú do time dele (`deposit`) ou de volta (`withdraw`).
export function transfer(cave: Cave, playerId: string, id: ResourceId, amount: TransferAmount, direction: TransferDirection): TransferResult {
  const player = cave.players.get(playerId);
  if (!player) return "unknown-player";
  if (!nearOwnChest(cave, player)) return "far";
  const chest = cave.chests[player.team];
  const [from, to]: [Stock, Stock] = direction === "deposit" ? [player, chest] : [chest, player];
  const have = stockAmount(from, id);
  const moved = wantedAmount(have, amount);
  if (moved <= 0) return "nothing";
  setStockAmount(from, id, have - moved);
  setStockAmount(to, id, stockAmount(to, id) + moved);
  return "moved";
}

// O que a view leva do baú do próprio time: só quem está na área de construção da base (o quadrado em
// volta da bandeira) fica sabendo o que há nele. Fora dela, a view não traz o baú.
export function chestView(cave: Cave, player: CavePlayer): ChestView | undefined {
  if (!inBuildArea(cave.map.flags[player.team], player.position.x, player.position.y)) return undefined;
  const { points, industrial, ammoStock } = cave.chests[player.team];
  return { points, industrial, ammoStock: { ...ammoStock }, near: nearOwnChest(cave, player) };
}
