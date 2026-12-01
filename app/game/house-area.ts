import type { House } from "@/app/types/cave";

// Onde fica a casa (só contas de posição, sem regras): a casa inteira, com as
// paredes, e o cômodo de dentro.
export const inHouse = (house: House, x: number, y: number) =>
  x >= house.x && y >= house.y && x < house.x + house.size && y < house.y + house.size;

// As duas células em frente à porta (a de dentro e a de fora): quem põe peça ali tampa a passagem.
export function inFrontOfDoor(house: House, x: number, y: number): boolean {
  const towardCenter = house.door.x > house.x + house.size / 2 ? 1 : -1;
  return y === house.door.y && (x === house.door.x - towardCenter || x === house.door.x + towardCenter);
}

// Dentro do cômodo (sem as paredes).
export const inRoom = (house: House, x: number, y: number) =>
  x > house.x && y > house.y && x < house.x + house.size - 1 && y < house.y + house.size - 1;
