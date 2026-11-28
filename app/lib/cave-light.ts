import { VISION_RADIUS } from "@/app/types/cave";

// Luz da caverna (só aparência). A regra de quem vê o quê é do servidor
// (app/game/vision.ts); aqui só decidimos quão clara cada célula fica.

export type Visibility = "visivel" | "explorado" | "desconhecido";

// Luz da área já explorada que está fora da visão agora.
export const PENUMBRA = 0.3;
// Até esta distância a luz é plena; depois cai até EDGE_LIGHT no limite da visão.
const FULL_LIGHT_RADIUS = 3;
const EDGE_LIGHT = 0.55;
export const CORRIDOR_LIGHT_RADIUS = 22;
const CORRIDOR_EDGE_LIGHT = 0.45;

// Luz (0 a 1) de uma célula visível a (dx, dy) células do jogador.
export function lightLevel(dx: number, dy: number, straightCorridor = false): number {
  const distance = Math.hypot(dx, dy);
  const radius = straightCorridor ? CORRIDOR_LIGHT_RADIUS : VISION_RADIUS;
  if (distance > radius) return 0;
  if (distance <= FULL_LIGHT_RADIUS) return 1;
  const edgeLight = straightCorridor && distance > VISION_RADIUS ? CORRIDOR_EDGE_LIGHT : EDGE_LIGHT;
  const startLight = straightCorridor && distance > VISION_RADIUS ? EDGE_LIGHT : 1;
  const startRadius = straightCorridor && distance > VISION_RADIUS ? VISION_RADIUS : FULL_LIGHT_RADIUS;
  const t = (distance - startRadius) / (radius - startRadius);
  return startLight - t * (startLight - edgeLight);
}
