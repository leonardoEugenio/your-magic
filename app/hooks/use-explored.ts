"use client";

import { useState } from "react";
import { EMPTY_EXPLORED, exploredFromRows, rememberView, type Explored } from "@/app/lib/explored";
import type { PlayerView } from "@/app/types/cave";

// A memória da área explorada. Com a memória do time vinda do servidor (`teamRows`),
// é ela: o que alguém do seu time já viu, e nada do que o outro time viu. Sem ela
// (o "ver tudo" ligado não grava), junta cada view nova ao que já tinha.
export function useExplored(view: PlayerView): Explored {
  const [state, setState] = useState(() => ({ view, explored: view.teamRows ? exploredFromRows(view.teamRows) : rememberView(EMPTY_EXPLORED, view) }));

  // Padrão "guardar a view anterior no estado" (como em use-cave-motion).
  if (state.view !== view) {
    let explored = state.explored;
    if (view.teamRows) {
      // Só refaz quando a memória do time mudou (linhas novas do servidor).
      if (view.teamRows !== state.view.teamRows) explored = exploredFromRows(view.teamRows);
    } else {
      // A visão do mapa (160 × 60 células) só é relida quando chega uma nova.
      explored = rememberView(state.explored, view, view.sightRows === state.view.sightRows);
    }
    setState({ view, explored });
    return explored;
  }
  return state.explored;
}
