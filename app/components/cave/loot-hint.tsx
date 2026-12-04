"use client";

import { useEffect, useState } from "react";
import { HelpBalloon } from "@/app/components/cave/help-balloon";
import type { LootHintView, Position } from "@/app/types/cave";

export const LOOT_TEXT = "F: Saquear corpo";
export const LOOTING_TEXT = "Saqueando…";

// be54: o convite do F em cima da lápide. Saqueando, o balão conta os segundos que faltam.
export function LootHint({ hint }: { hint: LootHintView }) {
  if (hint.remainingMs === undefined) return <HelpBalloon hud="loot-hint" tone="action" text={LOOT_TEXT} at={hint.at} />;
  // Cada valor novo do servidor recomeça a conta (o `key` remonta o contador).
  return <LootCountdown key={hint.remainingMs} remainingMs={hint.remainingMs} at={hint.at} />;
}

// A conta corre na tela a partir do que o servidor mandou, como a tela de morte; quem entrega os materiais é o servidor.
function LootCountdown({ remainingMs, at }: { remainingMs: number; at: Position }) {
  const [endsAt] = useState(() => performance.now() + remainingMs);
  const [now, setNow] = useState(() => performance.now());

  useEffect(() => {
    const timer = setInterval(() => setNow(performance.now()), 100);
    return () => clearInterval(timer);
  }, []);

  const seconds = Math.max(1, Math.ceil((endsAt - now) / 1000));
  return <HelpBalloon hud="loot-hint" tone="action" text={LOOTING_TEXT} detail={`${seconds} s`} at={at} />;
}
