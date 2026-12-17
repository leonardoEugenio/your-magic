"use client";

import { useCallback, useEffect, useState } from "react";
import { playHeardSounds } from "@/app/lib/sound-player";
import { refineHeardSounds } from "@/app/lib/heard-sounds";
import type { PlayerView } from "@/app/types/cave";
import type { HeardSound } from "@/app/types/sound";

// Quanto tempo o aviso "Sem munição" fica na tela depois de uma tentativa de atirar sem munição.
export const DRY_FIRE_HINT_MS = 5000;

// Conta as tentativas de atirar sem munição (o servidor avisa só quem tentou, pelo som "sem-municao").
// `id` muda a cada tentativa: uma nova tentativa reinicia os 5 segundos do aviso.
export function useDryFire() {
  const [dryFireId, setDryFireId] = useState(0);
  // Toca os sons do mundo (be29); se algum for o "plin" de quem tentou atirar sem munição, mostra o aviso.
  // `view`: a view atual, para trocar o som comum pelo som próprio da arma de quem fez (heard-sounds.ts).
  const playSounds = useCallback((sounds: HeardSound[], view: PlayerView | null = null) => {
    if (sounds.some((sound) => sound.key === "sem-municao")) setDryFireId((previous) => previous + 1);
    playHeardSounds(refineHeardSounds(sounds, view));
  }, []);
  return { dryFireId, playSounds };
}

// Verdadeiro por DRY_FIRE_HINT_MS depois de cada mudança do `id` (0 = nenhuma tentativa ainda).
export function useDryFireVisible(dryFireId: number): boolean {
  const [hiddenId, setHiddenId] = useState(0);
  useEffect(() => {
    if (dryFireId === 0) return;
    const timer = window.setTimeout(() => setHiddenId(dryFireId), DRY_FIRE_HINT_MS);
    return () => window.clearTimeout(timer);
  }, [dryFireId]);
  return dryFireId !== 0 && dryFireId !== hiddenId;
}
