import { playLocalSound } from "@/app/lib/sound-player";

// Sons feitos na hora com o Web Audio (sem arquivo de áudio): a sirene de duas
// notas é para o time que sofreu o alerta e o toque suave confirma. O som de
// acerto (be22) agora é o arquivo aprovado `acerto-jogador` (be29).

export type NoticeSound = "alarm" | "chime";
type Sound = NoticeSound;

type Note = { frequency: number; start: number; length: number; wave: OscillatorType; volume: number };

const SOUNDS: Record<Sound, Note[]> = {
  alarm: Array.from({ length: 6 }, (_, i) => ({ frequency: i % 2 === 0 ? 880 : 620, start: i * 0.28, length: 0.26, wave: "square" as const, volume: 0.12 })),
  chime: [
    { frequency: 660, start: 0, length: 0.18, wave: "sine", volume: 0.14 },
    { frequency: 990, start: 0.16, length: 0.3, wave: "sine", volume: 0.14 },
  ],
};

let context: AudioContext | null = null;

export function playNoticeSound(sound: NoticeSound): void {
  play(sound);
}

// Acertou alguém (be22; be29: o arquivo aprovado, no centro).
export function playHitSound(): void {
  playLocalSound("acerto-jogador");
}

function play(sound: Sound): void {
  try {
    context ??= new AudioContext();
    const audio = context;
    void audio.resume();
    for (const note of SOUNDS[sound]) {
      const oscillator = audio.createOscillator();
      const gain = audio.createGain();
      const begin = audio.currentTime + note.start;
      oscillator.type = note.wave;
      oscillator.frequency.value = note.frequency;
      gain.gain.setValueAtTime(note.volume, begin);
      gain.gain.exponentialRampToValueAtTime(0.001, begin + note.length);
      oscillator.connect(gain).connect(audio.destination);
      oscillator.start(begin);
      oscillator.stop(begin + note.length);
    }
  } catch {
    // Sem áudio (navegador bloqueou): o aviso na tela basta.
  }
}
