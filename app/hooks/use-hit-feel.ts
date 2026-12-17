"use client";

import { useEffect, useRef, useState } from "react";
import { startHitStop } from "@/app/lib/hit-stop";

// Quanto dura a tremida leve da tela quando o próprio jogador acerta alguém.
export const HIT_SHAKE_MS = 140;

// Sensação de acerto, só aparência. Quando o contador de acertos do jogador sobe, a tela segura
// um quadro (a pausa do acerto) e dá uma tremida curta. Devolve a classe da tremida, vazia sem
// acerto. Cada acerto novo troca o nome da animação, par ou ímpar, para ela recomeçar do zero.
// A primeira view, ao entrar no jogo, só guarda o valor.
export function useHitFeel(hitsLanded: number | undefined): string {
  const previous = useRef<number | undefined>(undefined);
  const [count, setCount] = useState(0);
  const [active, setActive] = useState(false);

  useEffect(() => {
    if (hitsLanded === undefined) return;
    const landed = previous.current !== undefined && hitsLanded > previous.current;
    previous.current = hitsLanded;
    if (!landed) return;
    startHitStop();
    setCount((value) => value + 1);
    setActive(true);
  }, [hitsLanded]);

  useEffect(() => {
    if (!active) return;
    const timer = setTimeout(() => setActive(false), HIT_SHAKE_MS);
    return () => clearTimeout(timer);
  }, [active, count]);

  if (!active) return "";
  return count % 2 ? "hit-shake" : "hit-shake-again";
}
