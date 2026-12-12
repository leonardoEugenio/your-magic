import { HelpBalloon } from "@/app/components/cave/help-balloon";
import { BASE_BUILDINGS } from "@/app/game/base-buildings";
import type { PlayerView } from "@/app/types/cave";

type Hint = NonNullable<PlayerView["repairHint"]>;

// Texto do convite de conserto (be61): só o que ainda falta.
export function repairHintText({ building, missing }: Hint): string {
  const parts = [
    missing.materiais > 0 && `${missing.materiais} ${missing.materiais === 1 ? "material" : "materiais"}`,
    missing.industrial > 0 && `${missing.industrial} ${missing.industrial === 1 ? "industrial" : "industriais"}`,
  ].filter(Boolean);
  return `F: Para consertar (${parts.join(" e ")}) ${BASE_BUILDINGS[building].name}`;
}

// Balão em cima da construção quebrada que o F conserta agora.
export function RepairHint({ hint }: { hint: Hint }) {
  return <HelpBalloon hud="repair-hint" tone="action" text={repairHintText(hint)} at={hint.at} />;
}
