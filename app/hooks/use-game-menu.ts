"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";

// Menu do jogo (Cheats, Trocar de time, Sair da sala): abre pelo ícone do topo ou pelo Esc.
// O estado vem antes dos outros atalhos da página, que param enquanto o menu está aberto.
export function useGameMenu() {
  const [open, setOpen] = useState(false);
  return { open, setOpen };
}

export type GameMenu = ReturnType<typeof useGameMenu>;

// Esc: com o menu aberto, fecha. Com outra coisa aberta (`blocked`: loja, inventário, mapa, times,
// cheats ou o modo construção), Esc só fecha essa coisa (cada uma cuida do seu Esc; `closeOthers`
// fecha as que não têm, como a lista de times e os cheats) e o menu não abre. Sem nada aberto, abre.
export function useGameMenuKey(menu: GameMenu, blocked: boolean, closeOthers: () => void) {
  const { open, setOpen } = menu;
  // Quando a tela ficou livre (nada aberto). O Esc que fecha o modo construção (ou outra janela) faz a
  // página redesenhar antes de este ouvinte rodar; se a tela ficou livre depois de a tecla descer, esse
  // Esc já foi gasto fechando algo e o menu não abre.
  const freeSince = useRef(0);
  useLayoutEffect(() => {
    if (!blocked) freeSince.current = performance.now();
  }, [blocked]);

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key !== "Escape" || event.repeat) return;
      // Esc num campo de texto (a forja) só tira o foco dele.
      if (event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement) return;
      if (open) setOpen(false);
      else if (blocked || freeSince.current > event.timeStamp) closeOthers();
      else setOpen(true);
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open, setOpen, blocked, closeOthers]);
}
