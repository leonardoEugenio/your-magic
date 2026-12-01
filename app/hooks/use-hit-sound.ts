"use client";

import { useEffect, useRef } from "react";
import { playHitSound } from "@/app/lib/alarm-sound";

// Toca o som de acerto quando o contador de acertos do jogador sobe (be22).
// A primeira view (entrar no jogo) só guarda o valor, sem tocar.
export function useHitSound(hitsLanded: number | undefined): void {
  const previous = useRef<number | undefined>(undefined);
  useEffect(() => {
    if (hitsLanded === undefined) return;
    if (previous.current !== undefined && hitsLanded > previous.current) playHitSound();
    previous.current = hitsLanded;
  }, [hitsLanded]);
}
