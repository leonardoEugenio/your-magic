"use client";

import { useEffect, useState } from "react";

// Tecla M abre e fecha o mapa inteiro; Esc fecha. Com outra tela na frente (`blocked`), não abre.
export function useMapToggle(blocked: boolean) {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement) return;
      if (event.key.toLowerCase() === "m" && !event.repeat && !event.ctrlKey && !event.metaKey) {
        if (!blocked || open) setOpen((current) => !current);
        return;
      }
      if (event.key === "Escape") setOpen(false);
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [blocked, open]);
  return { open, setOpen };
}
