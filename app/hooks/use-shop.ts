"use client";

import { useState } from "react";
import type { PlayerView } from "@/app/types/cave";

// O catálogo da loja abre de qualquer lugar (botão da barra ou tecla B) só para consulta. Comprar exige
// estar perto da loja da própria casa (`canBuy`; F perto dela também abre). Fecha sozinho se o jogador
// morrer ou levar dano: o jogo não para enquanto ele está aberto.
export function useShop(view: PlayerView | null) {
  // Vida do jogador na hora em que abriu (null: fechada).
  const [openedWith, setOpenedWith] = useState<number | null>(null);
  const health = view?.self.health ?? 0;
  const mustClose = view === null || view.death !== undefined || (openedWith !== null && health < openedWith);

  // Fecha na hora (ajuste de estado durante a renderização, sem efeito): depois disso, voltar para perto
  // da loja não a reabre sozinha.
  if (openedWith !== null && mustClose) setOpenedWith(null);

  return { open: openedWith !== null, canBuy: view?.shopNear === true, show: () => setOpenedWith(health), hide: () => setOpenedWith(null) };
}
