"use client";

import { useCallback, useEffect, useRef, useState, type RefObject } from "react";

// A cena da casa (tela inicial do menu): onde o boneco está, se está andando, qual painel está
// aberto e o quanto a porta abriu. Só aparência: quem cria ou entra em sala é a tela.

// As coisas da casa em que se clica: a estante (manual), a mesa (criar sala), o quadro (salas abertas) e a porta (código).
export type Spot = "estante" | "mesa" | "quadro" | "porta";

// Quanto o boneco leva para andar até onde foi chamado (o mesmo tempo está no CSS, em `.menu-hero`).
export const WALK_MS = 420;
// A porta abre em 3 passos, um a cada DOOR_STEP_MS, depois que o boneco chega.
const DOOR_STEP_MS = 70;

export type HouseScene = {
  // Posição do boneco, em fração da largura da cena (0 a 1).
  heroX: number;
  walking: "left" | "right" | null;
  open: Spot | null;
  // Quanto a porta abriu: 0 fechada, 3 toda aberta.
  door: number;
  go: (spot: Spot) => void;
  close: () => void;
};

type SceneRefs = { room: RefObject<HTMLElement | null>; register: (spot: Spot) => (element: HTMLButtonElement | null) => void };

// `leaving`: entrou numa sala — o painel fecha, o boneco corre até a porta e ela abre.
export function useHouseScene(leaving: boolean): HouseScene & SceneRefs {
  const room = useRef<HTMLElement>(null);
  const spots = useRef<Partial<Record<Spot, HTMLButtonElement | null>>>({});
  const [heroX, setHeroX] = useState(0.5);
  const [walking, setWalking] = useState<"left" | "right" | null>(null);
  const [open, setOpen] = useState<Spot | null>(null);
  const [door, setDoor] = useState(0);
  const timers = useRef<number[]>([]);
  const later = useCallback((run: () => void, ms: number) => {
    timers.current.push(window.setTimeout(run, ms));
  }, []);
  useEffect(() => {
    const pending = timers.current;
    return () => pending.forEach(window.clearTimeout);
  }, []);

  // Onde fica o meio de uma coisa da casa, em fração da largura da cena.
  const centerOf = useCallback((spot: Spot): number => {
    const element = spots.current[spot];
    const frame = room.current?.getBoundingClientRect();
    if (!element || !frame || frame.width === 0) return 0.5;
    const box = element.getBoundingClientRect();
    return (box.left + box.width / 2 - frame.left) / frame.width;
  }, []);

  const register = useCallback(
    (spot: Spot) => (element: HTMLButtonElement | null) => {
      spots.current[spot] = element;
    },
    [],
  );

  const go = (spot: Spot) => {
    if (leaving || walking) return;
    const target = centerOf(spot);
    setOpen(null);
    setWalking(target < heroX ? "left" : "right");
    setHeroX(target);
    later(() => {
      setWalking(null);
      setOpen(spot);
    }, WALK_MS);
  };

  // Esc fecha o painel aberto.
  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  // Saindo para a sala: corre até a porta e ela abre de uma vez.
  useEffect(() => {
    if (!leaving) return;
    later(() => {
      setWalking("right");
      setHeroX(centerOf("porta"));
    }, 0);
    for (const step of [1, 2, 3]) later(() => setDoor(step), WALK_MS + step * DOOR_STEP_MS);
  }, [leaving, later, centerOf]);

  return { room, register, heroX, walking, open: leaving ? null : open, door, go, close: () => setOpen(null) };
}
