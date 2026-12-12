"use client";

import { useMemo } from "react";
import { EMPTY_EXPLORED, exploredFromRows, type Explored } from "@/app/lib/explored";
import type { PlayerView } from "@/app/types/cave";

// A memória do servidor (o que você já viu), refeita só quando o servidor manda uma nova.
export function useMemoryExplored(view: PlayerView): Explored {
  const rows = view.memoryRows;
  return useMemo(() => (rows ? exploredFromRows(rows) : EMPTY_EXPLORED), [rows]);
}
