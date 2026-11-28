import type { Cave, CavePlayer, House, Position } from "@/app/types/cave";
import { VISION_RADIUS } from "@/app/types/cave";
import type { Team } from "@/app/types/room";
import type { StructureType } from "@/app/types/structure";
import { STRUCTURES } from "@/app/types/structure";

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

function place(cave: Cave, team: Team, at: Position, type: StructureType) {
  const index = at.y * cave.map.width + at.x;
  cave.map.cells[index] = ".";
  cave.structures.set(index, { type, team, health: STRUCTURES[type].health, ownerId: "" });
}

// Ergue as duas casas (ao criar a caverna). A porta fica no lado que dá
// para o meio do mapa; a escada, no canto de baixo do lado oposto.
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
        if (!inRoom(house, x, y)) place(cave, team, { x, y }, "parede_casa");
      }
    }
    place(cave, team, house.door, "porta");
    place(cave, team, house.stairs, "escada");
    return house;
  });
}

// Andar de cima: só se anda dentro da área da casa (o telhado).
export function blocksOnRoof(cave: Cave, x: number, y: number): boolean {
  return !houseAt(cave, x, y);
}

// Do telhado, enxerga por cima das paredes até ROOF_VISION_RADIUS.
export const seenFromRoof = (from: Position, to: Position) =>
  (to.x - from.x) ** 2 + (to.y - from.y) ** 2 <= ROOF_VISION_RADIUS ** 2;

// `me` vê `other`? Quem está dentro de um cômodo (no chão) fica sob o
// telhado: só quem está no mesmo cômodo o vê. Quem está no telhado aparece
// para todos por perto, mesmo atrás de paredes.
export function seesPlayer(cave: Cave, me: CavePlayer, other: CavePlayer, cellVisible: boolean): boolean {
  const roofed = other.floor === 0 ? cave.houses.find((house) => inRoom(house, other.position.x, other.position.y)) : undefined;
  if (roofed) return me.floor === 0 && inRoom(roofed, me.position.x, me.position.y);
  if (other.floor === 1) return seenFromRoof(me.position, other.position) || cellVisible;
  return cellVisible;
}
