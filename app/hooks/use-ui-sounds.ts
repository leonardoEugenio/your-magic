"use client";

import { useEffect, useRef } from "react";
import { playHeardSounds, playLocalSound, preloadSounds } from "@/app/lib/sound-player";
import { loadSprites } from "@/app/lib/sprites";
import type { PlayerView, Position } from "@/app/types/cave";
import type { Team } from "@/app/types/room";

// Sons de interface e de partida que a tela toca sozinha (só aparência, nada vem do servidor).

// Clique em qualquer botão das telas de menu. Só os 3 sons do menu baixam aqui, e só no primeiro
// toque: os sons da partida (3,5 MB) baixam quando a partida começa (use-room.ts).
export function useMenuClickSound(): void {
  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      if (event.target instanceof Element && event.target.closest("button")) playLocalSound("menu-clique");
    };
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, []);
}

// Um painel que abre e fecha (loja, mochila, painel do menu). A primeira renderização só guarda o valor.
export function useOpenSound(open: boolean): void {
  const previous = useRef(open);
  useEffect(() => {
    if (open === previous.current) return;
    previous.current = open;
    playLocalSound(open ? "menu-abre" : "menu-fecha");
  }, [open]);
}

// Começo da partida (a caverna entrou na tela) e o fim: vitória ou derrota do time do jogador.
export function useMatchSounds(winner: Team | undefined, team: Team): void {
  useEffect(() => playLocalSound("partida-comeca"), []);
  useEffect(() => {
    if (winner) playLocalSound(winner === team ? "vitoria" : "derrota");
  }, [winner, team]);
}

// C4 plantado à vista: o som sai de onde ele apareceu. A primeira view só guarda os que já existiam.
export function useChargeSound(view: PlayerView): void {
  const known = useRef<Set<string> | null>(null);
  useEffect(() => {
    const self = view.selfAt;
    const cells = (view.charges ?? []).map((charge: Position) => ({ x: view.origin.x + charge.x, y: view.origin.y + charge.y }));
    const fresh = cells.filter((cell) => known.current && !known.current.has(`${cell.x},${cell.y}`));
    known.current = new Set(cells.map((cell) => `${cell.x},${cell.y}`));
    if (self) playHeardSounds(fresh.map((cell) => ({ key: "c4-planta" as const, dx: cell.x + 0.5 - self.x, dy: cell.y + 0.5 - self.y })));
  }, [view]);
}

// Na sala, enquanto todos esperam o começo: baixa o que a partida vai usar, na ordem em que a tela
// precisa (o motor e a arte primeiro, que a caverna espera para aparecer; os sons depois, que não
// seguram nada). Assim a partida abre na hora, e a tela inicial continua leve.
export function useMatchPrefetch(inRoom: boolean): void {
  useEffect(() => {
    if (!inRoom) return;
    void Promise.all([import("pixi.js"), loadSprites()]).then(preloadSounds);
  }, [inRoom]);
}
