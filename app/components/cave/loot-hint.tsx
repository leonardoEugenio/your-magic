"use client";

import { useEffect, useState } from "react";
import { HelpBalloon } from "@/app/components/cave/help-balloon";
import type { LootHintView, Position } from "@/app/types/cave";

export const LOOT_TEXT = "F: Saquear corpo";
export const LOOTING_TEXT = "Saqueando…";

// be54: o convite do F em cima da lápide. Saqueando, o balão conta os segundos que faltam.
export function LootHint({ hint }: { hint: LootHintView }) {
  if (hint.remainingMs === undefined) return <HelpBalloon hud="loot-hint" tone="action" text={LOOT_TEXT} at={hint.at} />;
  return <LootCountdown remainingMs={hint.remainingMs} at={hint.at} />;
}

// A conta corre na tela a partir do que o servidor mandou; quem entrega os materiais é o servidor.
// O balão é o mesmo o saque inteiro: um valor novo só recomeça a conta (remontar faria ele piscar).
function LootCountdown({ remainingMs, at }: { remainingMs: number; at: Position }) {
  const [left, setLeft] = useState(remainingMs);

  useEffect(() => {
    const endsAt = performance.now() + remainingMs;
    const timer = setInterval(() => setLeft(endsAt - performance.now()), 100);
    return () => clearInterval(timer);
  }, [remainingMs]);

  // O `min` cobre o instante entre o valor novo chegar e o relógio andar.
  const seconds = Math.max(1, Math.ceil(Math.min(left, remainingMs) / 1000));
  return <HelpBalloon hud="loot-hint" tone="action" text={LOOTING_TEXT} detail={`${seconds} s`} at={at} />;
}
