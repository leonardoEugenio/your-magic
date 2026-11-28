import { lightLevel, PENUMBRA, type Visibility } from "@/app/lib/cave-light";
import { MAP_WIDTH, VIEW_HEIGHT, VIEW_WIDTH } from "@/app/types/cave";

// Sombra da visão (só aparência): a escuridão de cada célula da janela, com uma
// margem em volta. Vira uma imagem pequena (1 pixel por célula) que o PixiJS
// amplia com suavização — a borda fica macia sem filtro de desfoque.

// Margem que cobre o mapa inteiro ao redor da janela atual.
export const LIGHT_MARGIN = MAP_WIDTH;
export const LIGHT_WIDTH = VIEW_WIDTH + 2 * LIGHT_MARGIN;
export const LIGHT_HEIGHT = VIEW_HEIGHT + 2 * LIGHT_MARGIN;
// Escuridão da memória longe da janela (fora da imagem de luz).
export const MEMORY_DARKNESS = 1 - PENUMBRA;

const CENTER_X = Math.floor(VIEW_WIDTH / 2);
const CENTER_Y = Math.floor(VIEW_HEIGHT / 2);

// Escuridão (0 = clara, 1 = preta) de uma célula da janela.
export function darkness(state: Visibility, x: number, y: number): number {
  if (state === "visivel") {
    return 1 - lightLevel(x - CENTER_X, y - CENTER_Y, true);
  }
  return state === "explorado" ? MEMORY_DARKNESS : 1;
}

// Escuridão máxima de uma célula iluminada (tiro, explosão), mesmo fora do raio.
export const LIT_DARKNESS = 0.2;

// Escuridão de cada pixel da imagem de luz, linha a linha. `visibility` recebe
// coordenadas da janela (podem sair dela, na margem). `isLit` diz se a célula
// está acesa por luz externa: ela fica clara (até LIT_DARKNESS) mesmo longe.
export function lightAlphas(
  visibility: (x: number, y: number) => Visibility,
  isLit: (x: number, y: number) => boolean = () => false,
): Float32Array {
  const alphas = new Float32Array(LIGHT_WIDTH * LIGHT_HEIGHT);
  for (let row = 0; row < LIGHT_HEIGHT; row++) {
    for (let col = 0; col < LIGHT_WIDTH; col++) {
      const x = col - LIGHT_MARGIN;
      const y = row - LIGHT_MARGIN;
      const state = visibility(x, y);
      const dark = darkness(state, x, y);
      alphas[row * LIGHT_WIDTH + col] = isLit(x, y) ? Math.min(dark, LIT_DARKNESS) : dark;
    }
  }
  return alphas;
}
