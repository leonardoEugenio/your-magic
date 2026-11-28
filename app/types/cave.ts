import type { Team } from "@/app/types/room";

export const MAP_WIDTH = 100;
export const MAP_HEIGHT = 60;
export const VIEW_WIDTH = 21;
export const VIEW_HEIGHT = 15;
export const MOVE_COOLDOWN_MS = 100;

// Um caractere por célula: "#" parede · "." caminho · "X" rocha da borda ·
// "r" bandeira vermelha · "b" bandeira azul · " " escondida (só na view).
export type CellChar = "#" | "." | "X" | "r" | "b";
export type ViewChar = CellChar | " ";

export const DIRECTIONS = ["up", "down", "left", "right"] as const;
export type Direction = (typeof DIRECTIONS)[number];

export type Position = { x: number; y: number };

export type Weapon = { name: string; range: number; cooldownMs: number };

export const STARTING_PUNCH: Weapon = { name: "soco", range: 1, cooldownMs: 100 };

export type CaveMap = {
  width: number;
  height: number;
  cells: CellChar[];
  flags: Record<Team, Position>;
};

export type CavePlayer = {
  id: string;
  username: string;
  team: Team;
  position: Position;
  points: number;
  weapon: Weapon;
  lastMoveAt: number;
  lastPunchAt: number;
};

export type Cave = {
  map: CaveMap;
  players: Map<string, CavePlayer>;
};

export type VisiblePlayer = { username: string; team: Team; x: number; y: number };

export type PlayerView = {
  rows: string[];
  players: VisiblePlayer[];
  points: number;
  team: Team;
  arrowAngle: number;
};
