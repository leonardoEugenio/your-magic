"use client";

import { useState } from "react";
import type { PlayerView } from "@/app/types/cave";

// A loja abre com F perto da loja da própria casa (be44: o botão da barra e a tecla B saíram). Comprar exige
// estar perto dela (`canBuy`). Fecha sozinho se o jogador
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
