import { hearingAt } from "@/app/game/sound";
import { MASTER_VOLUME, SOUND_CATALOG, soundUrl } from "@/app/lib/sound-catalog";
import type { HeardSound, LocalSoundKey, SoundKey, SoundSpec } from "@/app/types/sound";

// be29: tocador de sons do jogo (Web Audio), pensado para não pesar. Cada arquivo é baixado e
// decodificado uma vez só (cache de AudioBuffer). Tocam no máximo MAX_VOICES sons ao mesmo tempo
// (o novo é ignorado) e o mesmo som pedido de novo antes de REPEAT_MS toca uma vez só. Nada passa
// pelo estado do React: a mensagem do socket chama o tocador direto.
export const MAX_VOICES = 12;
export const REPEAT_MS = 40;

export type Playback = { volume: number; pan: number };

const LISTENER = { x: 0, y: 0 };

// Como tocar um som ouvido a (dx, dy) células: volume pela distância e lado pela direção (perfil do catálogo).
export function playbackOf(key: SoundKey, dx: number, dy: number): Playback {
  const { volume, pan } = hearingAt(LISTENER, { x: dx, y: dy }, SOUND_CATALOG[key].profile);
  return { volume: volume * MASTER_VOLUME, pan };
}

// Altura de um toque: `pitch` com uma variação de até ± `pitchVariance`.
export function playbackRate(spec: SoundSpec, random: () => number = Math.random): number {
  return spec.pitch * (1 + (random() * 2 - 1) * spec.pitchVariance);
}

let context: AudioContext | null = null;
const buffers = new Map<string, Promise<AudioBuffer | null>>();
const lastPlayedAt = new Map<SoundKey, number>();
const nextVariation = new Map<SoundKey, number>();
let voices = 0;

function audioContext(): AudioContext | null {
  if (typeof AudioContext === "undefined") return null; // servidor ou navegador sem Web Audio
  context ??= new AudioContext();
  return context;
}

function loadBuffer(audio: AudioContext, file: string): Promise<AudioBuffer | null> {
  let buffer = buffers.get(file);
  if (!buffer) {
    buffer = fetch(soundUrl(file))
      .then((response) => response.arrayBuffer())
      .then((data) => audio.decodeAudioData(data))
      .catch(() => null); // sem o arquivo, o jogo segue mudo
    buffers.set(file, buffer);
  }
  return buffer;
}

// Baixa e decodifica todos os sons antes do primeiro toque (o primeiro tiro não atrasa).
export function preloadSounds(): void {
  const audio = audioContext();
  if (!audio) return;
  for (const spec of Object.values(SOUND_CATALOG)) for (const file of spec.files) void loadBuffer(audio, file);
}

// As variações aprovadas de um som se alternam a cada toque.
function nextFile(key: SoundKey): string {
  const files = SOUND_CATALOG[key].files;
  const index = nextVariation.get(key) ?? 0;
  nextVariation.set(key, (index + 1) % files.length);
  return files[index];
}

export function playSound(key: SoundKey, { volume, pan }: Playback, now: number = performance.now()): void {
  if (volume <= 0) return;
  if (now - (lastPlayedAt.get(key) ?? -Infinity) < REPEAT_MS) return;
  if (voices >= MAX_VOICES) return;
  const audio = audioContext();
  if (!audio) return;
  lastPlayedAt.set(key, now);
  voices += 1;
  if (audio.state === "suspended") void audio.resume().catch(() => {});
  const spec = SOUND_CATALOG[key];
  void loadBuffer(audio, nextFile(key)).then((buffer) => {
    if (!buffer) {
      voices -= 1;
      return;
    }
    const source = audio.createBufferSource();
    source.buffer = buffer;
    source.playbackRate.value = playbackRate(spec);
    const gain = audio.createGain();
    gain.gain.value = volume;
    const panner = audio.createStereoPanner();
    panner.pan.value = pan;
    source.connect(gain).connect(panner).connect(audio.destination);
    source.onended = () => {
      voices -= 1;
      source.disconnect();
    };
    source.start();
  });
}

// Sons do mundo que chegaram do servidor (já filtrados pelo alcance).
export function playHeardSounds(sounds: HeardSound[]): void {
  for (const { key, dx, dy } of sounds) playSound(key, playbackOf(key, dx, dy));
}

// Sons do próprio jogador (acerto e dano): no centro, no volume do catálogo.
export function playLocalSound(key: LocalSoundKey): void {
  playSound(key, { volume: SOUND_CATALOG[key].profile.volume * MASTER_VOLUME, pan: 0 });
}

// Só para testes: começa do zero (contexto, cache e contadores).
export function resetSoundPlayer(): void {
  context = null;
  buffers.clear();
  lastPlayedAt.clear();
  nextVariation.clear();
  voices = 0;
}
