"use client";

import { useSyncExternalStore } from "react";

// O nome do jogador, lembrado entre uma visita e outra (localStorage). O servidor
// desenha a página sem nome e o navegador troca pelo salvo logo depois, sem brigar
// com o HTML que veio pronto (por isso useSyncExternalStore, e não um useState).
const KEY = "your-magic-nome";
const listeners = new Set<() => void>();
// Sem armazenamento (aba anônima): o nome vale só enquanto a página está aberta.
let memory = "";

function read(): string {
  try {
    return localStorage.getItem(KEY) ?? memory;
  } catch {
    return memory;
  }
}

function write(name: string) {
  memory = name;
  try {
    localStorage.setItem(KEY, name);
  } catch {
    // sem armazenamento: fica só na memória
  }
  listeners.forEach((listener) => listener());
}

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

export function useSavedName(): [string, (name: string) => void] {
  return [useSyncExternalStore(subscribe, read, () => ""), write];
}
