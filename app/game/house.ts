import type { Cave, CavePlayer, House, Position } from "@/app/types/cave";
import { VISION_RADIUS } from "@/app/types/cave";
import type { Team } from "@/app/types/room";
import type { StructureType } from "@/app/types/structure";
import { isTowerCell, STRUCTURES } from "@/app/types/structure";
import type { Weapon } from "@/app/types/weapon";
import { overlaps } from "@/app/game/body";
import { inHouse, inRoom } from "@/app/game/house-area";
import { alignToTower } from "@/app/game/tower";
import { damagePlayer, playerDamageOf } from "@/app/game/health";
import { meleeTarget } from "@/app/game/melee-target";
import { blocksBody, structureAt } from "@/app/game/structures";
import { setCell } from "@/app/game/grid";
import { buildingSpot } from "@/app/game/base-buildings";

// Casa inicial (fase B): um cômodo de HOUSE_SIZE × HOUSE_SIZE com a bandeira
// no meio, paredes na borda, porta virada para o meio do mapa e uma escada
// num canto. A escada leva ao andar de cima (o telhado), de onde se vê longe.

export const HOUSE_SIZE = 7;
// Do telhado se enxerga mais longe e por cima das paredes.
export const ROOF_VISION_RADIUS = VISION_RADIUS + 3;

export { inHouse, inRoom };

const half = Math.floor(HOUSE_SIZE / 2);

export const houseAt = (cave: Cave, x: number, y: number) => cave.houses.find((house) => inHouse(house, x, y));

function place(cave: Cave, team: Team, at: Position, type: StructureType, indestructible = false) {
  const index = at.y * cave.map.width + at.x;
  setCell(cave.map, index, ".");
  cave.structures.set(index, { type, team, health: STRUCTURES[type].health, ownerId: "", ...(indestructible && { indestructible }) });
}

// Ergue as duas casas (ao criar a caverna). A porta fica no lado que dá
// para o meio do mapa; a escada, no canto de baixo do lado oposto. A casa inteira (paredes,
// porta, escada e loja) nunca quebra: o inimigo só entra pela porta, que fica aberta para ele. O armazém
// já está lá dentro, quebrado, no canto de cima do lado da porta.
export function buildHouses(cave: Cave): void {
  cave.houses = (["vermelho", "azul"] as Team[]).map((team) => {
    const flag = cave.map.flags[team];
    const toCenter = flag.x < cave.map.width / 2 ? 1 : -1;
    const house: House = {
      team,
      x: flag.x - half,
      y: flag.y - half,
      size: HOUSE_SIZE,
      door: { x: flag.x + toCenter * half, y: flag.y },
      stairs: { x: flag.x - toCenter * (half - 1), y: flag.y + half - 1 },
      // A loja fica no canto de dentro de cima, longe da porta (a escada está no de baixo).
      shop: { x: flag.x - toCenter * (half - 1), y: flag.y - (half - 1) },
    };
    for (let y = house.y; y < house.y + house.size; y++) {
      for (let x = house.x; x < house.x + house.size; x++) {
        if (!inRoom(house, x, y)) place(cave, team, { x, y }, "parede_casa", true);
      }
    }
    place(cave, team, house.door, "porta", true);
    place(cave, team, house.stairs, "escada", true);
    place(cave, team, house.shop, "loja", true);
    place(cave, team, buildingSpot(house, "armazem"), "armazem_quebrado", true);
    clearYard(cave, house);
    return house;
  });
  // A estação de cura também já está lá, quebrada, no canto de baixo do lado da porta.
  cave.stations = cave.houses.map((house) => ({ team: house.team, at: buildingSpot(house, "estacao_cura"), built: false }));
}

// Quintal vazio em volta da casa, sem nada para quebrar (a rocha da borda
// fica): YARD_SIDE células livres acima e abaixo dela e YARD_DEPTH células
// para fora da porta, em direção ao meio do mapa. Só depois disso começa a
// parte que dá para minerar.
const YARD_DEPTH = 10;
const YARD_SIDE = 6;
const YARD_WALL = 2;

// Área protegida da casa: ela mais o quintal (retângulo reto).
export function yardBounds(house: House): { x0: number; x1: number; y0: number; y1: number } {
  const toCenter = house.door.x > house.x + house.size / 2 ? 1 : -1;
  return {
    x0: toCenter === 1 ? house.x : house.door.x - YARD_DEPTH,
    x1: toCenter === 1 ? house.door.x + YARD_DEPTH : house.x + house.size - 1,
    y0: house.y - YARD_SIDE,
    y1: house.y + house.size - 1 + YARD_SIDE,
  };
}

// Limpa o quintal e fecha uma moldura de YARD_WALL células de parede em volta
// dele: nenhum bolsão da caverna encosta no quintal; para sair, só minerando.
function clearYard(cave: Cave, house: House) {
  const { x0, x1, y0, y1 } = yardBounds(house);
  const { width, height } = cave.map;
  for (let y = y0 - YARD_WALL; y <= y1 + YARD_WALL; y++) {
    for (let x = x0 - YARD_WALL; x <= x1 + YARD_WALL; x++) {
      if (x <= 0 || y <= 0 || x >= width - 1 || y >= height - 1) continue;
      const index = y * width + x;
      const inside = x >= x0 && x <= x1 && y >= y0 && y <= y1;
      if (inside && (cave.map.cells[index] === "#" || cave.map.cells[index] === "i")) setCell(cave.map, index, ".");
      if (!inside && cave.map.cells[index] === ".") setCell(cave.map, index, "#");
    }
  }
}

// Golpe dado do telhado: segue a mira até o alcance e só acerta o primeiro
// inimigo no caminho (por cima das paredes); não quebra bloco nenhum.
export function roofStrike(cave: Cave, player: CavePlayer, weapon: Weapon, angle: number): void {
  const target = meleeTarget(cave, player, angle, weapon.max_range);
  if (target) damagePlayer(cave, player, target.enemy, playerDamageOf(weapon), { how: "weapon", weapon: weapon.name });
}

// Andar de cima: só se anda sobre o telhado da casa ou sobre as células de uma torre de vigia.
export function blocksOnRoof(cave: Cave, x: number, y: number): boolean {
  if (houseAt(cave, x, y)) return false;
  const structure = structureAt(cave, x, y);
  return !(structure && isTowerCell(structure.type));
}

// Da torre de vigia se enxerga por cima das paredes, um pouco menos longe que do telhado.
export const TOWER_VISION_RADIUS = VISION_RADIUS + 2;

// Raio de visão de quem está no andar de cima: o do telhado da casa ou o da torre.
export function elevatedRadius(cave: Cave, player: CavePlayer): number {
  return houseAt(cave, player.position.x, player.position.y) ? ROOF_VISION_RADIUS : TOWER_VISION_RADIUS;
}

// De cima, enxerga por cima das paredes até `radius`.
export const seenFromRoof = (from: Position, to: Position, radius = ROOF_VISION_RADIUS) =>
  (to.x - from.x) ** 2 + (to.y - from.y) ** 2 <= radius ** 2;

// O cômodo (sob o telhado) onde o jogador está, se estiver no chão dentro de uma casa.
export function roomOf(cave: Cave, player: CavePlayer): House | undefined {
  return player.floor === 0 ? cave.houses.find((house) => inRoom(house, player.position.x, player.position.y)) : undefined;
}

// `me` vê `other`? Quem está no chão dentro de um cômodo fica sob o telhado: só
// quem está no mesmo cômodo o vê. Entre andares se enxerga: do telhado vê-se o chão
// em volta (menos dentro dos cômodos) e do chão vê-se quem está no telhado (menos
// de dentro de um cômodo, que fica embaixo dele). `cellVisible` já diz se a posição
// de `other` está à vista do andar de `me` (para o telhado, a casa inteira à vista).
export function seesPlayer(cave: Cave, me: CavePlayer, other: CavePlayer, cellVisible: boolean): boolean {
  const otherRoom = roomOf(cave, other);
  const myRoom = roomOf(cave, me);
  if (me.floor === other.floor) return otherRoom ? myRoom === otherRoom : cellVisible;
  if (me.floor === 0) return cellVisible && !myRoom;
  return cellVisible && !otherRoom;
}

// Quem está no telhado é visto do chão se alguma parte da casa está à vista
// (`seen` diz se uma célula do mapa está à vista de quem olha).
export function roofSeenFromGround(cave: Cave, other: CavePlayer, seen: (x: number, y: number) => boolean): boolean {
  const house = houseAt(cave, other.position.x, other.position.y);
  // Na torre: basta a célula dela estar à vista.
  if (!house) return seen(other.position.x, other.position.y);
  for (let y = house.y; y < house.y + house.size; y++) {
    for (let x = house.x; x < house.x + house.size; x++) {
      if (seen(x, y)) return true;
    }
  }
  return false;
}

// Escada (sobe e desce). Só vale ao entrar na célula dela e fica travada até
// o boneco sair dela, para não subir e descer sem parar. Para descer, o corpo
// precisa caber no chão: senão ele nasceria enfiado numa parede e ficaria preso.
export function takeStairs(cave: Cave, player: CavePlayer): void {
  const here = structureAt(cave, player.position.x, player.position.y)?.type;
  const onStairs = here === "escada" || here === "torre_entrada";
  if (!onStairs) {
    player.stairsLocked = false;
    return;
  }
  if (player.stairsLocked) return;
  if (here === "torre_entrada" && player.floor === 0) alignToTower(cave, player.exact, player.position);
  // Para subir o corpo precisa caber em cima. Na torre só o meio da entrada serve, senão
  // ele nasceria enfiado no que não existe lá em cima e ficaria preso.
  const fitsOnRoof = !overlaps(player.exact.x, player.exact.y, (x, y) => blocksOnRoof(cave, x, y));
  if (player.floor === 0 && !fitsOnRoof) return;
  const fitsOnGround = !overlaps(player.exact.x, player.exact.y, (x, y) => blocksBody(cave, x, y, player.team));
  if (player.floor === 1 && !fitsOnGround) return;
  player.floor = 1 - player.floor;
  player.stairsLocked = true;
}
