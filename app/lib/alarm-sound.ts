// Sons feitos na hora com o Web Audio (sem arquivo de áudio): a sirene de duas
// notas é para o time que sofreu o alerta, o toque suave confirma e o "hit"
// (be22) é o estalo curto de quando o tiro acerta alguém.

export type NoticeSound = "alarm" | "chime";
type Sound = NoticeSound | "hit";

type Note = { frequency: number; start: number; length: number; wave: OscillatorType; volume: number };

const SOUNDS: Record<Sound, Note[]> = {
  alarm: Array.from({ length: 6 }, (_, i) => ({ frequency: i % 2 === 0 ? 880 : 620, start: i * 0.28, length: 0.26, wave: "square" as const, volume: 0.12 })),
  chime: [
    { frequency: 660, start: 0, length: 0.18, wave: "sine", volume: 0.14 },
    { frequency: 990, start: 0.16, length: 0.3, wave: "sine", volume: 0.14 },
  ],
  hit: [
    { frequency: 1320, start: 0, length: 0.05, wave: "square", volume: 0.1 },
    { frequency: 1760, start: 0.03, length: 0.08, wave: "triangle", volume: 0.12 },
  ],
};

let context: AudioContext | null = null;

export function playNoticeSound(sound: NoticeSound): void {
  play(sound);
}

// O tiro acertou alguém (be22).
export function playHitSound(): void {
  play("hit");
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
