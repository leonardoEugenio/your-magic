"use client";

import { useCallback, useSyncExternalStore } from "react";

// Escolha do jogador de ver ou não a sombra da visão (be13). Fica salva no
// navegador; sem escolha salva, a sombra vem ligada.
export const SHADOW_STORAGE_KEY = "your-magic:sombra";

const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function readShadow(): boolean {
  return localStorage.getItem(SHADOW_STORAGE_KEY) !== "desligada";
}

// No servidor não há localStorage: a primeira pintura usa o padrão (ligada).
const serverShadow = () => true;

export function useShadowSetting(): { shadow: boolean; toggleShadow: () => void } {
  const shadow = useSyncExternalStore(subscribe, readShadow, serverShadow);

  const toggleShadow = useCallback(() => {
    localStorage.setItem(SHADOW_STORAGE_KEY, readShadow() ? "desligada" : "ligada");
    listeners.forEach((listener) => listener());
  }, []);

  return { shadow, toggleShadow };
}
