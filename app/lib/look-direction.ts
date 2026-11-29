import { directionForAngle } from "@/app/game/grid";
import type { Direction, SpriteState } from "@/app/types/cave";

// Para onde o rosto olha (be15): a direção mais próxima da mira. Sem mira, a
// direção do passo, como antes.
export function lookDirection(sprite: SpriteState, lookAngle = sprite.lookAngle): Direction {
  return lookAngle === undefined ? sprite.facing : directionForAngle(lookAngle);
}
