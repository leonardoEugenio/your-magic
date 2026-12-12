import { HelpBalloon } from "@/app/components/cave/help-balloon";
import { ItemIcon } from "@/app/components/cave/item-icon";
import { BASE_BUILDINGS } from "@/app/game/base-buildings";
import type { PlayerView } from "@/app/types/cave";

type Hint = NonNullable<PlayerView["repairHint"]>;

// O que falta, um material ao lado do outro: a quantidade e o ícone dele (o nome fica para o leitor de tela).
function MissingMaterials({ missing }: { missing: Hint["missing"] }) {
  const parts = [
    { amount: missing.materiais, frame: "material", name: missing.materiais === 1 ? "material" : "materiais" },
    { amount: missing.industrial, frame: "industrial", name: missing.industrial === 1 ? "industrial" : "industriais" },
  ].filter((part) => part.amount > 0);
  return (
    <span className="flex items-center gap-3 text-sm sm:text-base">
      {parts.map((part) => (
        <span key={part.frame} className="flex items-center gap-1">
          {part.amount}
          <ItemIcon frame={part.frame} className="size-5" />
          <span className="sr-only">{part.name}</span>
        </span>
      ))}
    </span>
  );
}

// Balão em cima da construção quebrada que o F conserta agora (be61): o convite e, embaixo, o que ainda falta.
export function RepairHint({ hint }: { hint: Hint }) {
  const text = `F: Para consertar ${BASE_BUILDINGS[hint.building].name}`;
  return <HelpBalloon hud="repair-hint" tone="action" text={text} detail={<MissingMaterials missing={hint.missing} />} at={hint.at} />;
}
