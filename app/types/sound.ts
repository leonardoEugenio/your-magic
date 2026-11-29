// Perfil de audição: como o volume de um som cai com a distância (em células).
export const FALLOFFS = ["linear", "suave"] as const;
export type Falloff = (typeof FALLOFFS)[number];

export type SoundProfile = {
  range: number; // de `range` células em diante não se ouve
  fullVolumeRange: number; // até aqui o volume é o base
  volume: number; // volume base, de 0 a 1
  falloff: Falloff;
};
