import { lightLevel, PENUMBRA, type Visibility } from "@/app/lib/cave-light";
import { MAP_HEIGHT, MAP_WIDTH, VIEW_HEIGHT, VIEW_WIDTH } from "@/app/types/cave";

// Sombra da visão (só aparência): a escuridão de cada célula do mapa. Vira uma
// imagem pequena (1 pixel por célula) que o PixiJS amplia com suavização — a
// borda fica macia sem filtro de desfoque.

// A imagem de luz cobre só o mapa, presa em (0, 0). Fora dele é tudo escuro.
export const LIGHT_WIDTH = MAP_WIDTH;
export const LIGHT_HEIGHT = MAP_HEIGHT;
// Escuridão da memória longe da janela.
export const MEMORY_DARKNESS = 1 - PENUMBRA;

const CENTER_X = Math.floor(VIEW_WIDTH / 2);
const CENTER_Y = Math.floor(VIEW_HEIGHT / 2);

// Escuridão (0 = clara, 1 = preta) de uma célula, em coordenadas da janela.
export function darkness(state: Visibility, x: number, y: number): number {
  if (state === "visivel") {
    return 1 - lightLevel(x - CENTER_X, y - CENTER_Y, true);
  }
  return state === "explorado" ? MEMORY_DARKNESS : 1;
}

// Escuridão máxima de uma célula iluminada (tiro, explosão), mesmo fora do raio.
export const LIT_DARKNESS = 0.2;

// Bytes RGBA da imagem de luz: a cor `rgb` em todos os pixels, alfa 0.
export function createLightPixels(rgb: number): Uint8ClampedArray<ArrayBuffer> {
  const pixels = new Uint8ClampedArray(LIGHT_WIDTH * LIGHT_HEIGHT * 4);
  for (let i = 0; i < pixels.length; i += 4) {
    pixels[i] = (rgb >> 16) & 0xff;
    pixels[i + 1] = (rgb >> 8) & 0xff;
    pixels[i + 2] = rgb & 0xff;
  }
  return pixels;
}

// Escreve o alfa (escuridão) de cada célula do mapa direto nos bytes da imagem.
// `visibility` e `isLit` recebem coordenadas do mapa; `origin` é o canto da
// janela no mapa. Célula acesa por luz externa fica clara (até LIT_DARKNESS).
export function writeLightAlphas(
  pixels: Uint8ClampedArray,
  origin: { x: number; y: number },
  visibility: (x: number, y: number) => Visibility,
  isLit: (x: number, y: number) => boolean = () => false,
): void {
  for (let y = 0; y < LIGHT_HEIGHT; y++) {
    for (let x = 0; x < LIGHT_WIDTH; x++) {
      const dark = darkness(visibility(x, y), x - origin.x, y - origin.y);
      const alpha = isLit(x, y) ? Math.min(dark, LIT_DARKNESS) : dark;
      pixels[(y * LIGHT_WIDTH + x) * 4 + 3] = Math.round(alpha * 255);
    }
  }
}
