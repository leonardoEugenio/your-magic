import type { PlayerView, Position } from "@/app/types/cave";
import { HealHint } from "@/app/components/cave/heal-hint";
import { InteractHint } from "@/app/components/cave/interact-hint";
import { TurretReloadHint } from "@/app/components/cave/turret-reload-hint";

// Célula do mapa de um jogador à vista (o aliado do convite de cura).
function playerCell(view: PlayerView, username?: string): Position | undefined {
  const player = username === undefined ? undefined : view.players.find((visible) => visible.username === username);
  return player && (player.at ?? { x: view.origin.x + player.x, y: view.origin.y + player.y });
}

// Os convites da tecla F, presos ao mapa (be44: num balão em cima do alvo). be40: o de cura vale
// antes dos da torreta, da loja e do armazém.
export function HelpHints({ view }: { view: PlayerView }) {
  if (view.healHint) return <HealHint hint={view.healHint} at={playerCell(view, view.healHint.username)} />;
  return (
    <>
      <TurretReloadHint reload={view.turretReload} />
      <InteractHint view={view} />
    </>
  );
}
