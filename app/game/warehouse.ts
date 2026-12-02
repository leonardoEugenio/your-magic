import type { Cave, CavePlayer, Position } from "@/app/types/cave";
import {
  emptyAmmo,
  AMMO_KINDS,
  type AmmoKind,
  type Warehouse,
  type WarehouseView,
  type ResourceId,
  type Stock,
  type TransferAmount,
  type TransferDirection,
} from "@/app/types/resources";
import type { Team } from "@/app/types/room";
import { inBuildArea } from "@/app/types/structure";
import { inFrontOfDoor } from "@/app/game/house-area";

// Armazém do time: o jogador compra na loja da casa e coloca na área da base (um por time). Guarda os
// materiais, o material industrial e as munições da base. Os materiais dele pagam toda construção do
// time (nunca os do jogador), e as munições recarregam as defesas (a torreta). Se um inimigo o quebra,
// o time perde tudo o que havia nele; se o time o desmonta, perde metade. O servidor decide tudo.

// Até onde o jogador alcança o armazém para abrir (F ou Tab) e mexer nele, do centro do boneco ao centro dele.
export const WAREHOUSE_REACH = 2.5;

export function newWarehouse(at: Position): Warehouse {
  return { at: { ...at }, points: 0, industrial: 0, ammoStock: emptyAmmo() };
}

// Nenhum time começa com armazém: ele é comprado na loja e colocado no mapa.
export function noWarehouses(): Record<Team, Warehouse | null> {
  return { vermelho: null, azul: null };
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

// Munição média que o time guarda no armazém (zero sem armazém): a torreta recarrega com ela.
export const mediaAmmoOf = (cave: Cave, team: Team): number => cave.warehouses[team]?.ammoStock.media ?? 0;

// Tira `amount` de munição média do armazém do time (quem chama já conferiu que há).
export function takeMediaAmmo(cave: Cave, team: Team, amount: number): void {
  const warehouse = cave.warehouses[team];
  if (warehouse) warehouse.ammoStock.media -= amount;
}

// Distância do jogador ao armazém do time dele, se ele estiver vivo, no chão e ao alcance (senão, null).
export function warehouseDistance(cave: Cave, player: CavePlayer): number | null {
  const warehouse = cave.warehouses[player.team];
  if (!warehouse || player.dead || player.floor !== 0) return null;
  const distance = Math.hypot(warehouse.at.x - player.exact.x, warehouse.at.y - player.exact.y);
  return distance <= WAREHOUSE_REACH ? distance : null;
}

// O jogador está vivo, no chão e perto do armazém do time dele?
export const nearOwnWarehouse = (cave: Cave, player: CavePlayer): boolean => warehouseDistance(cave, player) !== null;

// Quanto passar: um, a metade (arredondada para cima) ou tudo o que há na origem.
function wantedAmount(have: number, amount: TransferAmount): number {
  if (amount === "all") return have;
  if (amount === "half") return Math.ceil(have / 2);
  return Math.min(1, have);
}

// "moved": passou · "nothing": não havia nada do recurso na origem · "far": longe do armazém (ou o time não tem um).
export type TransferResult = "moved" | "nothing" | "far" | "unknown-player";

// Passa um recurso do jogador para o armazém do time dele (`deposit`) ou de volta (`withdraw`).
export function transfer(cave: Cave, playerId: string, id: ResourceId, amount: TransferAmount, direction: TransferDirection): TransferResult {
  const player = cave.players.get(playerId);
  if (!player) return "unknown-player";
  const warehouse = cave.warehouses[player.team];
  if (!warehouse || !nearOwnWarehouse(cave, player)) return "far";
  const [from, to]: [Stock, Stock] = direction === "deposit" ? [player, warehouse] : [warehouse, player];
  const have = stockAmount(from, id);
  const moved = wantedAmount(have, amount);
  if (moved <= 0) return "nothing";
  setStockAmount(from, id, have - moved);
  setStockAmount(to, id, stockAmount(to, id) + moved);
  return "moved";
}

// Onde o armazém não pode ficar: em cima da bandeira do time e nas duas células em frente à porta da
// casa (a de dentro e a de fora), para não tapar a passagem.
export function blocksDoorway(cave: Cave, x: number, y: number): boolean {
  if (Object.values(cave.map.flags).some((flag) => flag.x === x && flag.y === y)) return true;
  return cave.houses.some((house) => inFrontOfDoor(house, x, y));
}

// Quebrado por um inimigo (ou derrubado por explosão): o time perde tudo o que havia no armazém.
export function loseWarehouse(cave: Cave, team: Team): void {
  cave.warehouses[team] = null;
}

// Desmontado pelo próprio time: metade de cada recurso se perde (arredonda para baixo) e a outra metade
// vai para quem desmontou. O armazém some.
export function dismantleWarehouse(cave: Cave, player: CavePlayer): void {
  const warehouse = cave.warehouses[player.team];
  if (!warehouse) return;
  const kept = (amount: number) => amount - Math.floor(amount / 2);
  player.points += kept(warehouse.points);
  player.industrial += kept(warehouse.industrial);
  for (const kind of AMMO_KINDS) player.ammoStock[kind] += kept(warehouse.ammoStock[kind]);
  loseWarehouse(cave, player.team);
}

// O que a view leva do armazém do próprio time: só quem está na área de construção da base (o quadrado em
// volta da bandeira) fica sabendo o que há nele. Fora dela, ou sem armazém, a view não traz nada.
export function warehouseView(cave: Cave, player: CavePlayer): WarehouseView | undefined {
  const warehouse = cave.warehouses[player.team];
  if (!warehouse || !inBuildArea(cave.map.flags[player.team], player.position.x, player.position.y)) return undefined;
  const { points, industrial, ammoStock } = warehouse;
  return { points, industrial, ammoStock: { ...ammoStock }, near: nearOwnWarehouse(cave, player), at: { ...warehouse.at } };
}
