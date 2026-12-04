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

// Quanto esperar, depois de a tela da sala aparecer, para começar a baixar a partida: a chegada
// (a luz da porta fechando e o boneco saindo da casa) roda liso, sem disputar o processador.
const PREFETCH_AFTER_MS = 900;

// Na sala, enquanto todos esperam o começo, baixa o que a partida vai usar, um pedaço de cada vez e
// na ordem em que a tela precisa. Primeiro o motor e a arte, que a caverna espera para aparecer, e
// depois os sons, que não seguram nada. Assim a partida abre na hora, a tela inicial continua leve
// e a passagem pela porta não engasga. O parâmetro diz se a tela da sala já está à vista.
export function useMatchPrefetch(ready: boolean): void {
  useEffect(() => {
    if (!ready) return;
    const timer = window.setTimeout(() => {
      void import("pixi.js")
        .then(() => loadSprites())
        .then(() => preloadSounds());
    }, PREFETCH_AFTER_MS);
    return () => window.clearTimeout(timer);
  }, [ready]);
}
