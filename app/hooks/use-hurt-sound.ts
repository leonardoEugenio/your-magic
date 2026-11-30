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

// be34: clique baixinho quando o item da mão (espaço selecionado) muda. A primeira view só guarda.
export function useSwapSound(selectedSlot: number | undefined): void {
  const previous = useRef<number | undefined>(undefined);
  useEffect(() => {
    if (previous.current !== undefined && selectedSlot !== undefined && selectedSlot !== previous.current) playLocalSound("troca-item");
    previous.current = selectedSlot;
  }, [selectedSlot]);
}

// Os sons das ações direto no jogador: acerto (contador sobe), dano (vida cai) e troca do item da mão.
export function usePlayerSounds(hitsLanded: number | undefined, health: number, selectedSlot?: number): void {
  useHitSound(hitsLanded);
  useHurtSound(health);
  useSwapSound(selectedSlot);
}
