import type { HealHintView } from "@/app/types/cave";

// be40: texto do convite de cura (tecla F) para o aliado ferido colado.
export function healHintText({ username }: HealHintView): string {
  return `Aperte F para curar ${username}`;
}

// Com uma poção na mão e um aliado ferido colado, o convite aparece embaixo do boneco.
export function HealHint({ hint }: { hint?: HealHintView }) {
  if (!hint) return null;
  return (
    <p
      role="status"
      data-hud="heal-hint"
      className="pointer-events-none fixed bottom-28 left-1/2 z-20 -translate-x-1/2 rounded-full border-2 border-cave-stone/80 bg-cave-panel/85 px-4 py-1.5 text-sm font-semibold text-emerald-300"
    >
      {healHintText(hint)}
    </p>
  );
}
