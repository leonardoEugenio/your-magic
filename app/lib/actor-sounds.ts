import { playHeardSounds, playLocalSound } from "@/app/lib/sound-player";
import type { SpriteState } from "@/app/types/cave";
import type { SeenSoundKey } from "@/app/types/sound";

// Sons que a tela toca ao VER o que um boneco acabou de fazer (só aparência: o servidor não manda
// nada novo). Compara o boneco de antes com o de agora, a cada view.

// O giro do machado dura 3 s: o som dele se repete enquanto o boneco gira.
export const SPIN_SOUND_MS = 950;

// O que o boneco acabou de fazer que tem som próprio.
export function seenSounds(before: SpriteState, now: SpriteState): SeenSoundKey[] {
  const sounds: SeenSoundKey[] = [];
  if (now.dead && !before.dead && !now.dummy) sounds.push("morte");
  if (now.drawing && !before.drawing) sounds.push("arco-puxa");
  // A picareta só faz barulho de pedra quando acerta um bloco (o servidor diz para onde foi o golpe).
  if (now.punches !== before.punches && now.weapon === "Picareta" && now.hitAngle !== undefined) sounds.push("picareta-pedra");
  return sounds;
}

// Toca os sons de um boneco. `rel`: onde ele está, em células a partir do próprio jogador.
export function playActorSounds(before: SpriteState, now: SpriteState, self: boolean, rel: { dx: number; dy: number }): void {
  playHeardSounds(seenSounds(before, now).map((key) => ({ key, ...rel })));
  // Renascer: só o próprio jogador ouve o dele.
  if (self && before.dead && !now.dead) playLocalSound("renascer");
}

export function playSpinSound(rel: { dx: number; dy: number }): void {
  playHeardSounds([{ key: "machado-giro", ...rel }]);
}
