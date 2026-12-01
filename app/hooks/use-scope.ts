"use client";

import { useCallback, useEffect, useRef, useState, type RefObject } from "react";
import type { ClientMessage } from "@/app/lib/room-messages";
import type { LaserAim } from "@/app/lib/aim-laser";
import { aimSpeed, heldRangeOf, heldScopeOf } from "@/app/lib/scope-view";
import type { PlayerView } from "@/app/types/cave";

// Mira com luneta pelo botão direito: segurar mira, soltar para. Só arma com
// luneta (sniper, pistola, binóculo); trocar de arma, sair da janela ou soltar
// o botão em qualquer lugar da tela para de mirar.
export function useScope(view: PlayerView, scoping: boolean, onScope: (on: boolean) => void) {
  const held = heldScopeOf(view);
  const latest = useRef({ held, onScope });
  useEffect(() => {
    latest.current = { held, onScope };
  });

  useEffect(() => {
    const stop = (event: Event) => {
      if (!(event instanceof MouseEvent) || event.button === 2) latest.current.onScope(false);
    };
    window.addEventListener("mouseup", stop);
    window.addEventListener("blur", stop);
    return () => {
      window.removeEventListener("mouseup", stop);
      window.removeEventListener("blur", stop);
    };
  }, []);

  // A arma da mão mudou para uma sem luneta: a mira acaba.
  useEffect(() => {
    if (scoping && !held) onScope(false);
  }, [scoping, held, onScope]);

  const aim: LaserAim | undefined = scoping && held ? { scope: held, range: heldRangeOf(view) } : undefined;
  return {
    aim,
    // Botão direito apertado: começa a mirar se a arma tem luneta.
    start(): boolean {
      if (!latest.current.held) return false;
      latest.current.onScope(true);
      return true;
    },
  };
}

// Estado da mira no jogo (use-room): liga só com luneta na mão e avisa o servidor.
// O passo previsto anda a 1/3 mirando (`aimSpeed`).
export function useScopeState(send: (message: ClientMessage) => void, viewRef: RefObject<PlayerView | null>) {
  const [scoping, setScoping] = useState(false);
  const scopingRef = useRef(false);
  const scope = useCallback((on: boolean) => {
    const active = on && viewRef.current !== null && heldScopeOf(viewRef.current) !== undefined;
    if (active === scopingRef.current) return;
    scopingRef.current = active;
    setScoping(active);
    send({ type: "scope", on: active });
  }, [send, viewRef]);
  // Arco: puxando a corda (o tiro sai no "attack", ao soltar).
  const drawingRef = useRef(false);
  const draw = useCallback((on: boolean) => {
    if (on === drawingRef.current) return;
    drawingRef.current = on;
    send({ type: "draw", on });
  }, [send]);
  // Quanto da velocidade o passo previsto anda (1/3 mirando com luneta ou puxando o arco).
  const speed = useCallback((view: PlayerView) => aimSpeed(view, scopingRef.current, drawingRef.current), []);
  return { scoping, scope, draw, aimSpeed: speed };
}
