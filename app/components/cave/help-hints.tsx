import type { PlayerView, Position } from "@/app/types/cave";
import { HealHint } from "@/app/components/cave/heal-hint";
import { InteractHint } from "@/app/components/cave/interact-hint";
import { TurretReloadHint } from "@/app/components/cave/turret-reload-hint";
import { HelpBalloon } from "@/app/components/cave/help-balloon";
import { LootHint } from "@/app/components/cave/loot-hint";
import { RepairHint } from "@/app/components/cave/repair-hint";
import { BATTERY_MS, REWARD } from "@/app/game/miner";

// be51: o convite da mineradora explica o evento (quanto tempo ficar e o que se divide, be63), em letra menor.
export const BATTERY_HINT_DETAIL = `Fique ${BATTERY_MS / 1000} segundos na área e divida pelo tempo:\n${REWARD.industrial} Matéria industrial\n${REWARD.points} de matéria`;

// Célula do mapa de um jogador à vista (o aliado do convite de cura).
function playerCell(view: PlayerView, username?: string): Position | undefined {
  const player = username === undefined ? undefined : view.players.find((visible) => visible.username === username);
  return player && (player.at ?? { x: view.origin.x + player.x, y: view.origin.y + player.y });
}

// Os convites da tecla F, presos ao mapa (be44: num balão em cima do alvo), na ordem do F (AC-455): curar o
// aliado, recarregar a torreta, pegar a bandeira, ligar a mineradora, saquear a lápide (be54), e só então a loja, o conserto (be61) e o armazém.
export function HelpHints({ view }: { view: PlayerView }) {
  if (view.healHint) return <HealHint hint={view.healHint} at={playerCell(view, view.healHint.username)} />;
  if (view.turretReload) return <TurretReloadHint reload={view.turretReload} />;
  if (view.flagPickup) return <HelpBalloon hud="flag-hint" tone="action" text="F: Para pegar a bandeira" at={view.flagPickup} />;
  if (view.batteryDock) return <HelpBalloon hud="battery-hint" tone="action" text="F: ligar a mineradora" detail={BATTERY_HINT_DETAIL} at={view.batteryDock} />;
  if (view.lootHint) return <LootHint hint={view.lootHint} />;
  // be61: o servidor manda o conserto ou a loja, nunca os dois.
  if (view.repairHint && !view.gravePanel) return <RepairHint hint={view.repairHint} />;
  return <InteractHint view={view} />;
}

// be44: com a bandeira inimiga na mão, um balão menor em cima do próprio boneco diz o que fazer (no lugar da
// faixa que ficava embaixo). `at` é a célula do boneco no quadro do jogo (a câmera o mantém no centro).
export const DROP_FLAG_TEXT = "Leve a bandeira para sua base\nG Para soltar";

export function DropFlagHint({ carrying, at }: { carrying: boolean; at: Position }) {
  if (!carrying) return null;
  return <HelpBalloon hud="drop-flag-hint" tone="action" size="small" text={DROP_FLAG_TEXT} at={at} />;
}
