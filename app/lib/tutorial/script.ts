import { attack, move } from "@/app/game/cave";
import { setAiming } from "@/app/game/scope";
import type { World } from "@/app/lib/tutorial/world";
import type { Position } from "@/app/types/cave";

// O roteiro de uma cena do tutorial. Cada passo monta o próprio mundo e roda nele as ações, nas horas
// marcadas (ms desde o começo do passo). O balão aponta para `who`: um jogador ou uma célula da cena.

export type Act = { at: number; run: (world: World, now: number) => void };

export type Step = {
  say: string;
  who: string | readonly [number, number];
  ms?: number;
  setup?: (world: World) => void;
  acts?: Act[];
  // O convite da tecla F do jogo aparece neste passo (o balão da explicação sobe para não cobri-lo).
  hints?: boolean;
  // Quantas células o balão sobe acima de quem fala, para não cobrir o que o passo mostra.
  lift?: number;
};

export type Scene = { center?: Position; setup: (world: World) => void; steps: Step[] };

export const DEFAULT_STEP_MS = 3200;
export const TICK_MS = 50;

export const run = (at: number, fn: Act["run"]): Act[] => [{ at, run: fn }];

// Anda como quem segura a tecla: um passo a cada TICK_MS.
export const walk = (id: string, dx: number, dy: number, from: number, ms: number): Act[] =>
  Array.from({ length: Math.floor(ms / TICK_MS) }, (_, i) => ({ at: from + i * TICK_MS, run: (w: World, now: number) => void move(w.cave, id, dx, dy, now) }));

export const hit = (id: string, at: number, angle = 0, special = false): Act[] => run(at, (w, now) => void attack(w.cave, id, now, angle, special));

// Segura o clique: ataca de novo a cada `every` ms.
export const hold = (id: string, from: number, times: number, every: number, angle = 0): Act[] => Array.from({ length: times }, (_, i) => hit(id, from + i * every, angle)).flat();

export const aim = (id: string, at: number, on: boolean): Act[] => run(at, (w) => void setAiming(w.player(id), on));

// Quebra o texto em linhas curtas: o balão do jogo não quebra sozinho.
export function lines(text: string, width = 30): string {
  return text.split(" ").reduce<string[]>((all, word) => {
    const last = all[all.length - 1];
    if (last !== undefined && `${last} ${word}`.length <= width) all[all.length - 1] = `${last} ${word}`;
    else all.push(word);
    return all;
  }, []).join("\n");
}

export const seconds = (ms: number) => `${(ms / 1000).toLocaleString("pt-BR")} s`;
