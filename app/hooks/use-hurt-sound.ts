"use client";

import { useEffect, useRef } from "react";
import { useHitSound } from "@/app/hooks/use-hit-sound";
import { playLocalSound } from "@/app/lib/sound-player";

// be29: toca o "pim" de dano quando a vida do próprio jogador cai. Ação direto no jogador:
// processada aqui, a partir da view, sem evento do servidor. A primeira view só guarda o valor,
// e a vida subindo (renascer) não toca.
export function useHurtSound(health: number): void {
  const previous = useRef<number | undefined>(undefined);
  useEffect(() => {
    if (previous.current !== undefined && health < previous.current) playLocalSound("dano-recebido");
    previous.current = health;
  }, [health]);
}

// Os dois sons das ações direto no jogador: acerto (contador sobe) e dano (vida cai).
export function usePlayerSounds(hitsLanded: number | undefined, health: number): void {
  useHitSound(hitsLanded);
  useHurtSound(health);
}
