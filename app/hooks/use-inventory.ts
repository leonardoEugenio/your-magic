"use client";

import { useEffect, useState } from "react";

// Abre e fecha o inventário: Tab abre e fecha, Esc fecha. Com a loja, a lista de
// times ou a lápide na frente (`blocked`), o Tab não abre nada.
export function useInventory(blocked: boolean) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement) return;
      if (event.key === "Tab") {
        // Sem isso, o Tab passaria o foco pelos botões da página.
        event.preventDefault();
        if (!event.repeat && !blocked) setOpen((current) => !current);
        return;
      }
      if (event.key === "Escape") setOpen(false);
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [blocked]);

  return { open, setOpen };
}
