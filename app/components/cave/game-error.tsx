"use client";

import { useEffect, useState } from "react";
import { HighlightBox } from "@/app/components/cave/highlight";

// Quanto tempo o erro do servidor (ex.: "Sem munição para recarregar") fica na tela.
export const ERROR_MS = 5000;

// Erro do servidor no mesmo estilo dos outros avisos (moldura vermelha), logo abaixo do placar
// para não cobri-lo. Some sozinho; um erro novo monta de novo (use `key={mensagem}`).
export function GameError({ message }: { message: string }) {
  const [visible, setVisible] = useState(true);
  useEffect(() => {
    const timer = window.setTimeout(() => setVisible(false), ERROR_MS);
    return () => window.clearTimeout(timer);
  }, []);
  if (!visible) return null;
  return (
    <div className="pointer-events-none fixed inset-x-0 top-16 z-30 flex justify-center px-3 md:top-[7.5rem]">
      <HighlightBox tone="danger" role="alert">
        {message}
      </HighlightBox>
    </div>
  );
}
