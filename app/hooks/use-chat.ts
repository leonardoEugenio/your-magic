"use client";

import { useCallback, useEffect, useState } from "react";
import type { ChatEntry } from "@/app/types/chat";

// Quantas mensagens a tela guarda.
export const CHAT_LOG_SIZE = 8;

export type ChatMessage = ChatEntry & { id: number };

// As mensagens recebidas, da mais antiga para a mais nova.
export function useChatLog() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const receive = useCallback((entry: ChatEntry) => {
    setMessages((log) => [...log, { ...entry, id: (log.at(-1)?.id ?? 0) + 1 }].slice(-CHAT_LOG_SIZE));
  }, []);
  const clear = useCallback(() => setMessages([]), []);
  return { messages, receive, clear };
}

// Enter abre o chat. Com outra janela na frente (`blocked`), não abre, e o que estava aberto fecha.
export function useChatOpen(blocked: boolean) {
  const [open, setOpen] = useState(false);
  if (open && blocked) setOpen(false);

  useEffect(() => {
    if (blocked) return;
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key !== "Enter" || event.repeat || event.ctrlKey || event.metaKey || event.altKey) return;
      if (event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement) return;
      // Sem isso, o Enter também apertaria o botão que estiver com o foco.
      event.preventDefault();
      setOpen(true);
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [blocked]);

  const close = useCallback(() => setOpen(false), []);
  return { open, close };
}
