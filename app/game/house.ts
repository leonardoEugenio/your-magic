import type { Cave, CavePlayer, House, Position } from "@/app/types/cave";
import { VISION_RADIUS } from "@/app/types/cave";
import type { Team } from "@/app/types/room";
import type { StructureType } from "@/app/types/structure";
import { STRUCTURES } from "@/app/types/structure";
import type { Weapon } from "@/app/types/weapon";
import { overlaps } from "@/app/game/body";
import { damagePlayer, enemyAt, playerDamageOf } from "@/app/game/health";
import { blocksBody, structureAt } from "@/app/game/structures";

// Casa inicial (fase B): um cômodo de HOUSE_SIZE × HOUSE_SIZE com a bandeira
// no meio, paredes na borda, porta virada para o meio do mapa e uma escada
// num canto. A escada leva ao andar de cima (o telhado), de onde se vê longe.

export const HOUSE_SIZE = 7;
// Do telhado se enxerga mais longe e por cima das paredes.
export const ROOF_VISION_RADIUS = VISION_RADIUS + 3;

const half = Math.floor(HOUSE_SIZE / 2);

export const inHouse = (house: House, x: number, y: number) =>
  x >= house.x && y >= house.y && x < house.x + house.size && y < house.y + house.size;
// Dentro do cômodo (sem as paredes).
export const inRoom = (house: House, x: number, y: number) =>
  x > house.x && y > house.y && x < house.x + house.size - 1 && y < house.y + house.size - 1;

export const houseAt = (cave: Cave, x: number, y: number) => cave.houses.find((house) => inHouse(house, x, y));

function place(cave: Cave, team: Team, at: Position, type: StructureType, indestructible = false) {
  const index = at.y * cave.map.width + at.x;
  cave.map.cells[index] = ".";
  cave.structures.set(index, { type, team, health: STRUCTURES[type].health, ownerId: "", ...(indestructible && { indestructible }) });
}

// Canto da parede da casa (be33: as 4 quinas são indestrutíveis).
const isCorner = (house: House, x: number, y: number) =>
  (x === house.x || x === house.x + house.size - 1) && (y === house.y || y === house.y + house.size - 1);

// Ergue as duas casas (ao criar a caverna). A porta fica no lado que dá
// para o meio do mapa; a escada, no canto de baixo do lado oposto. As quinas
// e a escada nunca quebram (be33).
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
    };
    for (let y = house.y; y < house.y + house.size; y++) {
      for (let x = house.x; x < house.x + house.size; x++) {
        if (!inRoom(house, x, y)) place(cave, team, { x, y }, "parede_casa", isCorner(house, x, y));
      }
    }
    place(cave, team, house.door, "porta");
    place(cave, team, house.stairs, "escada", true);
    clearYard(cave, house);
    return house;
  });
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
      if (inside && (cave.map.cells[index] === "#" || cave.map.cells[index] === "i")) cave.map.cells[index] = ".";
      if (!inside && cave.map.cells[index] === ".") cave.map.cells[index] = "#";
    }
  }
}

// Golpe dado do telhado: segue a mira até o alcance e só acerta o primeiro
// inimigo no caminho (por cima das paredes); não quebra bloco nenhum.
export function roofStrike(cave: Cave, player: CavePlayer, weapon: Weapon, angle: number): void {
  const radians = (angle * Math.PI) / 180;
  for (let distance = 0.5; distance <= weapon.max_range; distance += 0.5) {
    const at = { x: Math.round(player.position.x + Math.cos(radians) * distance), y: Math.round(player.position.y + Math.sin(radians) * distance) };
    const enemy = enemyAt(cave, player, at);
    if (enemy) return void damagePlayer(cave, player, enemy, playerDamageOf(weapon), { how: "weapon", weapon: weapon.name });
  }
}

// Andar de cima: só se anda dentro da área da casa (o telhado).
export function blocksOnRoof(cave: Cave, x: number, y: number): boolean {
  return !houseAt(cave, x, y);
}

// Do telhado, enxerga por cima das paredes até ROOF_VISION_RADIUS.
export const seenFromRoof = (from: Position, to: Position) =>
  (to.x - from.x) ** 2 + (to.y - from.y) ** 2 <= ROOF_VISION_RADIUS ** 2;

// `me` vê `other`? Cada andar é um mundo à parte: quem está no telhado e quem
// está no chão não se enxergam. No chão, quem está dentro de um cômodo fica
// sob o telhado: só quem está no mesmo cômodo o vê.
export function seesPlayer(cave: Cave, me: CavePlayer, other: CavePlayer, cellVisible: boolean): boolean {
  if (me.floor !== other.floor) return false;
  const roofed = other.floor === 0 ? cave.houses.find((house) => inRoom(house, other.position.x, other.position.y)) : undefined;
  if (roofed) return inRoom(roofed, me.position.x, me.position.y);
  return cellVisible;
}

// Escada (sobe e desce). Só vale ao entrar na célula dela e fica travada até
// o boneco sair dela, para não subir e descer sem parar. Para descer, o corpo
// precisa caber no chão: senão ele nasceria enfiado numa parede e ficaria preso.
export function takeStairs(cave: Cave, player: CavePlayer): void {
  const onStairs = structureAt(cave, player.position.x, player.position.y)?.type === "escada";
  if (!onStairs) {
    player.stairsLocked = false;
    return;
  }
  if (player.stairsLocked) return;
  const fitsOnGround = !overlaps(player.exact.x, player.exact.y, (x, y) => blocksBody(cave, x, y, player.team));
  if (player.floor === 1 && !fitsOnGround) return;
  player.floor = 1 - player.floor;
  player.stairsLocked = true;
}
