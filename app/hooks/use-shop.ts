"use client";

import { useState } from "react";
import type { PlayerView } from "@/app/types/cave";

// A loja abre com F perto dela (a da própria casa) e fecha sozinha se o jogador se afastar, morrer ou
// levar dano: o jogo não para enquanto ela está aberta, e a loja fica no meio da base.
export function useShop(view: PlayerView | null) {
  // Vida do jogador na hora em que abriu (null: fechada).
  const [openedWith, setOpenedWith] = useState<number | null>(null);
  const health = view?.self.health ?? 0;
  const mustClose = view === null || !view.shopNear || view.death !== undefined || (openedWith !== null && health < openedWith);

  // Fecha na hora (ajuste de estado durante a renderização, sem efeito): depois disso, voltar para perto
  // da loja não a reabre sozinha.
  if (openedWith !== null && mustClose) setOpenedWith(null);

  return { open: openedWith !== null, show: () => setOpenedWith(health), hide: () => setOpenedWith(null) };
}
