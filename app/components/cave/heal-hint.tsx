import type { HealHintView, Position } from "@/app/types/cave";
import { HelpBalloon } from "@/app/components/cave/help-balloon";

// be40: texto do convite de cura (tecla F) para o aliado ferido colado.
export function healHintText({ username }: HealHintView): string {
  return `Aperte F para curar ${username}`;
}

// Com uma poção na mão e um aliado ferido colado, o convite aparece num balão em cima do aliado
// (be44). A posição é a célula dele na última view, como diz a ASM-311.
export function HealHint({ hint, at }: { hint?: HealHintView; at?: Position }) {
  if (!hint) return null;
  return <HelpBalloon hud="heal-hint" tone="action" text={healHintText(hint)} at={at} />;
}
