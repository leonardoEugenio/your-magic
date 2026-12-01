// Arte determinística da caverna: o que cada célula do mapa desenha depende só
// da posição absoluta dela. Assim as pedrinhas e os tons não mudam de lugar a
// cada renderização nem quando a câmera anda. Só aparência: nenhuma regra de jogo.

// Hash inteiro (32 bits, sem sinal) de uma célula; `salt` separa usos diferentes.
export function cellHash(x: number, y: number, salt = 0): number {
  let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(salt, 2246822519);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return h >>> 0;
}

// Parte das células de chão que ganha pedrinhas (o spec pede entre 10% e 35%).
const PEBBLE_PERCENT = 5.5;

export type PebbleSize = 1 | 2 | 3;
// Pedrinha no desenho da célula (tile de 16 × 16 unidades). Só existem pedras:
// cristais e tochas no chão ficam de fora de propósito.
export type Pebble = { kind: "pedra"; x: number; y: number; size: PebbleSize };

// 0 a 3 pedrinhas agrupadas perto de um ponto da célula, com tamanhos variados.
export function pebblesAt(x: number, y: number): Pebble[] {
  if (cellHash(x, y, 1) % 100 >= PEBBLE_PERCENT) return [];
  const count = 1 + (cellHash(x, y, 2) % 3);
  const centerX = 4 + (cellHash(x, y, 3) % 8);
  const centerY = 4 + (cellHash(x, y, 4) % 8);
  const pebbles: Pebble[] = [];
  for (let i = 0; i < count; i++) {
    const h = cellHash(x, y, 10 + i);
    // A primeira é a maior do grupo; as outras ficam em volta dela.
    const size = (i === 0 ? 1 + (h % 3) : 1 + (h % 2)) as PebbleSize;
    const offsetX = i === 0 ? 0 : ((h >>> 4) % 7) - 3;
    const offsetY = i === 0 ? 0 : ((h >>> 8) % 5) - 2;
    pebbles.push({
      kind: "pedra",
      size,
      x: clamp(centerX + offsetX, 1, 12),
      y: clamp(centerY + offsetY, 2, 13),
    });
  }
  return pebbles;
}

export type WallTone = 0 | 1 | 2;

// Pequena variação de tom entre paredes vizinhas (evita repetição).
export function wallTone(x: number, y: number): WallTone {
  return (cellHash(x, y, 5) % 3) as WallTone;
}

// Desloca a junta dos blocos de pedra por linha do mapa: blocos "irregulares".
export function blockSeam(x: number, y: number): number {
  return 5 + (cellHash(x, y, 6) % 7);
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}
