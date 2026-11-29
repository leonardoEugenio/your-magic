// Perfil de audição: como o volume de um som cai com a distância (em células).
export const FALLOFFS = ["linear", "suave"] as const;
export type Falloff = (typeof FALLOFFS)[number];

export type SoundProfile = {
  range: number; // de `range` células em diante não se ouve
  fullVolumeRange: number; // até aqui o volume é o base
  volume: number; // volume base, de 0 a 1
  falloff: Falloff;
  pan?: number; // 0 a 1: quanto o som vai para o lado da fonte (sem o campo, DEFAULT_PAN); 0 = sempre no centro
};

// Não vai 100% para um ouvido só: soa estranho no fone.
export const DEFAULT_PAN = 0.8;
