import type { Position } from "@/app/types/cave";
import type { SoundProfile } from "@/app/types/sound";

// Volume (0 a 1) de um som ouvido a `distance` células da fonte.
// Até `fullVolumeRange` é o volume base; de `range` em diante é 0; no meio cai.
export function hearingVolume(distance: number, profile: SoundProfile): number {
  const { range, fullVolumeRange, volume, falloff } = profile;
  if (distance <= fullVolumeRange) return volume;
  if (distance >= range) return 0;
  const t = (distance - fullVolumeRange) / (range - fullVolumeRange); // 0..1 no trecho da queda
  const drop = falloff === "suave" ? 3 * t * t - 2 * t * t * t : t; // smoothstep ou reta
  return volume * (1 - drop);
}

// Distância euclidiana entre o centro de quem ouve e o da fonte (paredes não abafam).
export function hearingVolumeAt(listener: Position, source: Position, profile: SoundProfile): number {
  return hearingVolume(Math.hypot(listener.x - source.x, listener.y - source.y), profile);
}
