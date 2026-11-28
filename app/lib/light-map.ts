import { lightLevel, PENUMBRA, type Visibility } from "@/app/lib/cave-light";
import { VIEW_HEIGHT, VIEW_WIDTH } from "@/app/types/cave";

// Sombra da visão (só aparência): a escuridão de cada célula da janela, com uma
// margem em volta. Vira uma imagem pequena (1 pixel por célula) que o PixiJS
// amplia com suavização — a borda fica macia sem filtro de desfoque.

export const LIGHT_MARGIN = 2;
export const LIGHT_WIDTH = VIEW_WIDTH + 2 * LIGHT_MARGIN;
export const LIGHT_HEIGHT = VIEW_HEIGHT + 2 * LIGHT_MARGIN;
// Escuridão da memória longe da janela (fora da imagem de luz).
export const MEMORY_DARKNESS = 1 - PENUMBRA;

const CENTER_X = Math.floor(VIEW_WIDTH / 2);
const CENTER_Y = Math.floor(VIEW_HEIGHT / 2);

// Escuridão (0 = clara, 1 = preta) de uma célula da janela.
export function darkness(state: Visibility, x: number, y: number): number {
  if (state === "visivel") return 1 - lightLevel(x - CENTER_X, y - CENTER_Y);
  return state === "explorado" ? MEMORY_DARKNESS : 1;
}

// Escuridão de cada pixel da imagem de luz, linha a linha. `visibility` recebe
// coordenadas da janela (podem sair dela, na margem).
export function lightAlphas(visibility: (x: number, y: number) => Visibility): Float32Array {
  const alphas = new Float32Array(LIGHT_WIDTH * LIGHT_HEIGHT);
  for (let row = 0; row < LIGHT_HEIGHT; row++) {
    for (let col = 0; col < LIGHT_WIDTH; col++) {
      const x = col - LIGHT_MARGIN;
      const y = row - LIGHT_MARGIN;
      alphas[row * LIGHT_WIDTH + col] = darkness(visibility(x, y), x, y);
    }
  }
  return alphas;
}
