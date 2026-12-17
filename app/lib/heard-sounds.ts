import type { PlayerView } from "@/app/types/cave";
import type { HeardSound, PlacedSound, SeenSoundKey } from "@/app/types/sound";

// O servidor manda o mesmo som para todo tiro ("tiro") e para o golpe da Espada e do Machado
// ("espada-corta-ar"). Aqui a tela troca pelo som próprio da arma, olhando quem está no lugar
// de onde o som veio e o que ele tem na mão. Só aparência: nada muda no servidor. Quem atirou
// fora da vista continua com o som comum.

// Som do servidor → arma na mão de quem fez → som próprio.
const BY_WEAPON: Partial<Record<HeardSound["key"], Record<string, SeenSoundKey>>> = {
  tiro: { Shotgun: "tiro-shotgun", Sniper: "tiro-sniper" },
  "espada-corta-ar": { Machado: "machado-golpe" },
};
// O som sai da posição exata de quem fez; a tela conhece a posição com um pouco de atraso.
const NEAR = 1.5;

type Holder = { dx: number; dy: number; weapon: string | null };

// Quem está à vista e o que segura, em células a partir do próprio jogador.
function holders(view: PlayerView): Holder[] {
  const self = view.selfAt;
  const others = view.players.flatMap((player) => (self && player.at ? [{ dx: player.at.x - self.x, dy: player.at.y - self.y, weapon: player.weapon }] : []));
  return [{ dx: 0, dy: 0, weapon: view.self.weapon }, ...others];
}

export function refineHeardSounds(sounds: readonly HeardSound[], view: PlayerView | null): PlacedSound[] {
  if (!view) return [...sounds];
  const seen = holders(view);
  return sounds.map((sound) => {
    const swaps = BY_WEAPON[sound.key];
    if (!swaps) return sound;
    const nearest = seen
      .map((holder) => ({ holder, distance: Math.hypot(holder.dx - sound.dx, holder.dy - sound.dy) }))
      .filter(({ distance }) => distance <= NEAR)
      .sort((a, b) => a.distance - b.distance)[0];
    const key = nearest?.holder.weapon ? swaps[nearest.holder.weapon] : undefined;
    return key ? { ...sound, key } : sound;
  });
}
