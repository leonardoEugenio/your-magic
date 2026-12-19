"use client";

import { useSyncExternalStore } from "react";
import { DEFAULT_SKIN, isSkinId, type SkinId } from "@/app/game/skins";

// A skin escolhida, lembrada entre uma visita e outra (localStorage), como o nome (use-saved-name.ts).
const KEY = "your-magic-skin";
const listeners = new Set<() => void>();
// Sem armazenamento (aba anônima): a skin vale só enquanto a página está aberta.
let memory: SkinId = DEFAULT_SKIN;

function read(): SkinId {
  try {
    const saved = localStorage.getItem(KEY);
    return isSkinId(saved) ? saved : memory;
  } catch {
    return memory;
  }
}

function write(skin: SkinId) {
  memory = skin;
  try {
    localStorage.setItem(KEY, skin);
  } catch {
    // sem armazenamento: fica só na memória
  }
  listeners.forEach((listener) => listener());
}

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

export function useSavedSkin(): [SkinId, (skin: SkinId) => void] {
  return [useSyncExternalStore(subscribe, read, () => DEFAULT_SKIN), write];
}
