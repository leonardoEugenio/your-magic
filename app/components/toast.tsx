"use client";

import { useEffect } from "react";

export const TOAST_DURATION_MS = 6000;

type ToastProps = {
  title: string;
  message: string;
  onClose: () => void;
  durationMs?: number;
};

// Aviso flutuante no canto da tela: some sozinho depois de `durationMs` ou ao
// clicar em "Fechar". Quem o mostra troca a `key` para reiniciar o tempo.
export function Toast({ title, message, onClose, durationMs = TOAST_DURATION_MS }: ToastProps) {
  useEffect(() => {
    const timer = setTimeout(onClose, durationMs);
    return () => clearTimeout(timer);
  }, [onClose, durationMs]);

  return (
    <div
      role="alert"
      aria-label={title}
      className="fixed bottom-4 left-4 right-4 z-50 flex items-start gap-3 rounded border border-red-700 bg-red-50 p-3 text-sm text-red-900 shadow-lg sm:left-auto sm:max-w-sm"
    >
      <div className="flex-1 break-words">
        <strong className="block">{title}</strong>
        <span>{message}</span>
      </div>
      <button
        type="button"
        onClick={(event) => {
          // Sem foco no botão, o Espaço do jogo não o aciona de novo.
          event.currentTarget.blur();
          onClose();
        }}
        className="rounded border border-red-700 px-2 py-0.5 text-xs"
      >
        Fechar
      </button>
    </div>
  );
}
