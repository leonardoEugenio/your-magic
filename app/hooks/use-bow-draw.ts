"use client";

import { useEffect, useRef } from "react";
import type { PlayerView } from "@/app/types/cave";

// Arco: apertar o clique esquerdo começa a puxar a corda (o servidor mede o tempo)
// e soltar atira na mira de agora. Trocar de arma ou sair da janela solta a
// corda sem atirar. `drawStart` é o começo da puxada, para a animação daqui.
export function useBowDraw(view: PlayerView, aimAngle: number, onDraw: (on: boolean) => void, onAttack: (angle: number) => void) {
  const slot = view.slotDetails[view.selectedSlot];
  const hasBow = slot?.status === "pronta" && slot.draw === true;
  const drawStart = useRef<number | null>(null);
  const latest = useRef({ hasBow, aimAngle, onDraw, onAttack });
  useEffect(() => {
    latest.current = { hasBow, aimAngle, onDraw, onAttack };
  });

  useEffect(() => {
    const cancel = () => {
      if (drawStart.current === null) return;
      drawStart.current = null;
      latest.current.onDraw(false);
    };
    // Soltou o botão (em qualquer lugar da tela): a flecha sai.
    const release = (event: MouseEvent) => {
      if (event.button !== 0 || drawStart.current === null) return;
      drawStart.current = null;
      // O tiro vai antes: o servidor mede a corda até ele (o "parou de puxar" depois não muda nada).
      latest.current.onAttack(latest.current.aimAngle);
      latest.current.onDraw(false);
    };
    window.addEventListener("mouseup", release);
    window.addEventListener("blur", cancel);
    if (!hasBow) cancel();
    return () => {
      window.removeEventListener("mouseup", release);
      window.removeEventListener("blur", cancel);
    };
  }, [hasBow]);

  return {
    drawStart,
    // Botão esquerdo apertado: começa a puxar se o arco está na mão.
    begin(): boolean {
      if (!latest.current.hasBow) return false;
      drawStart.current = performance.now();
      latest.current.onDraw(true);
      return true;
    },
  };
}
