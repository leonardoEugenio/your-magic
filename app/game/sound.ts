import { SOUND_CATALOG } from "@/app/lib/sound-catalog";
import type { Cave, Position } from "@/app/types/cave";
import { DEFAULT_PAN, type HeardSound, type SoundEvent, type SoundProfile, type WorldSoundKey } from "@/app/types/sound";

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

// Estéreo (−1 = só o fone esquerdo, +1 = só o direito): vai para o lado em que a fonte está na horizontal.
// Em cima/embaixo não cabe em dois canais: fica no centro e só o volume conta.
export function hearingPan(listener: Position, source: Position, profile: SoundProfile): number {
  const dx = source.x - listener.x;
  const distance = Math.hypot(dx, source.y - listener.y);
  if (distance === 0) return 0;
  return (profile.pan ?? DEFAULT_PAN) * (dx / distance);
}

// Volume e pan juntos: o que o jogo precisa para tocar o som para quem ouve.
export function hearingAt(listener: Position, source: Position, profile: SoundProfile): { volume: number; pan: number } {
  return { volume: hearingVolumeAt(listener, source, profile), pan: hearingPan(listener, source, profile) };
}

// be29: sons do mundo. O motor registra o som na posição em que aconteceu; a sessão esvazia a fila
// e cada jogador recebe só o que está ao alcance (perfil de audição do catálogo).
let nextSoundId = 1;

export function emitSound(cave: Cave, key: WorldSoundKey, position: Position, listenerId?: string): void {
  const event: SoundEvent = { id: nextSoundId++, key, position: { x: position.x, y: position.y } };
  if (listenerId) event.listenerId = listenerId;
  (cave.sounds ??= []).push(event);
}

// Tira da caverna os sons registrados (vão uma vez só para os jogadores).
export function drainSounds(cave: Cave): SoundEvent[] {
  return cave.sounds?.splice(0) ?? [];
}

// O que `listener` ouve: sons a menos que o alcance de cada um, com a posição relativa a ele.
// Som pessoal (com `listenerId`) só vai para o jogador `listenerId`.
export function soundsHeardBy(events: SoundEvent[], listener: Position, listenerId?: string): HeardSound[] {
  const heard: HeardSound[] = [];
  for (const { id, key, position, listenerId: only } of events) {
    if (only !== undefined && only !== listenerId) continue;
    const dx = position.x - listener.x;
    const dy = position.y - listener.y;
    if (Math.hypot(dx, dy) >= SOUND_CATALOG[key].profile.range) continue;
    heard.push({ id, key, dx: Math.round(dx * 100) / 100, dy: Math.round(dy * 100) / 100 });
  }
  return heard;
}
