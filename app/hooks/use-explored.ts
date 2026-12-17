"use client";

import { useState } from "react";
import { EMPTY_EXPLORED, exploredFromRows, rememberView, type Explored } from "@/app/lib/explored";
import type { PlayerView } from "@/app/types/cave";

// A memória da área explorada. Com a memória vinda do servidor (`memoryRows`),
// é ela: só o que você mesmo já viu. Sem ela
// (o "ver tudo" ligado não grava), junta cada view nova ao que já tinha.
export function useExplored(view: PlayerView): Explored {
  const [state, setState] = useState(() => ({ view, explored: view.memoryRows ? exploredFromRows(view.memoryRows) : rememberView(EMPTY_EXPLORED, view) }));

  // Padrão "guardar a view anterior no estado" (como em use-cave-motion).
  if (state.view !== view) {
    let explored = state.explored;
    if (view.memoryRows) {
      // Só refaz quando a memória mudou (linhas novas do servidor).
      if (view.memoryRows !== state.view.memoryRows) explored = exploredFromRows(view.memoryRows);
    } else {
      // A visão do mapa (160 × 60 células) só é relida quando chega uma nova.
      explored = rememberView(state.explored, view, view.sightRows === state.view.sightRows);
    }
    setState({ view, explored });
    return explored;
  }
  return state.explored;
}
