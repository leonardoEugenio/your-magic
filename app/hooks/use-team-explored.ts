"use client";

import { useMemo } from "react";
import { EMPTY_EXPLORED, exploredFromRows, type Explored } from "@/app/lib/explored";
import type { PlayerView } from "@/app/types/cave";

// A memória do time (o que alguém do seu time já viu), refeita só quando o servidor manda uma nova.
export function useTeamExplored(view: PlayerView): Explored {
  const rows = view.teamRows;
  return useMemo(() => (rows ? exploredFromRows(rows) : EMPTY_EXPLORED), [rows]);
}
