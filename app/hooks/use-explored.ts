"use client";

import { useState } from "react";
import { EMPTY_EXPLORED, rememberView, type Explored } from "@/app/lib/explored";
import type { PlayerView } from "@/app/types/cave";

// Junta à memória da área explorada cada view nova que chega do servidor.
export function useExplored(view: PlayerView): Explored {
  const [state, setState] = useState(() => ({ view, explored: rememberView(EMPTY_EXPLORED, view) }));

  // Padrão "guardar a view anterior no estado" (como em use-cave-motion).
  if (state.view !== view) {
    const explored = rememberView(state.explored, view);
    setState({ view, explored });
    return explored;
  }
  return state.explored;
}
