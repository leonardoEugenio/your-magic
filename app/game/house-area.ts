import type { House } from "@/app/types/cave";

// Onde fica a casa (só contas de posição, sem regras): a casa inteira, com as
// paredes, e o cômodo de dentro.
export const inHouse = (house: House, x: number, y: number) =>
  x >= house.x && y >= house.y && x < house.x + house.size && y < house.y + house.size;

// Dentro do cômodo (sem as paredes).
export const inRoom = (house: House, x: number, y: number) =>
  x > house.x && y > house.y && x < house.x + house.size - 1 && y < house.y + house.size - 1;
