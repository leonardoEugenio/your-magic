import { punchValues } from "@/app/lib/weapon-schema";
import type { Team } from "@/app/types/room";
import type { SlotView, Weapon, WeaponSlot, WeaponType } from "@/app/types/weapon";

export const MAP_WIDTH = 100;
export const MAP_HEIGHT = 60;
export const VIEW_WIDTH = 21;
export const VIEW_HEIGHT = 15;
export const MOVE_COOLDOWN_MS = 100;
// O passo pode chegar até 20 ms adiantado (atraso variável da rede); o
// adiantamento sai do passo seguinte, então a média continua 10 por segundo.
export const MOVE_TOLERANCE_MS = 20;
// Até onde o jogador enxerga, em células, do centro dele (distância em linha reta).
export const VISION_RADIUS = 7;
// Vida de cada parede: cada golpe tira o dano da arma (no mínimo 1). O soco
// (dano 1) quebra em dois golpes — é isso que dá o ritmo de cavar.
export const WALL_HEALTH = 2;

// Um caractere por célula: "#" parede · "." caminho · "X" rocha da borda ·
// "r" bandeira vermelha · "b" bandeira azul · " " escondida (só na view).
export type CellChar = "#" | "." | "X" | "r" | "b";
export type ViewChar = CellChar | " ";

export const DIRECTIONS = ["up", "down", "left", "right"] as const;
export type Direction = (typeof DIRECTIONS)[number];

export type Position = { x: number; y: number };

// O soco: dano 1, alcance 1, intervalo 100 ms, de graça. Toda arma criada parte dele.
export const STARTING_PUNCH: Weapon = { ...(punchValues() as Omit<Weapon, "price">), price: 0 };

export function punchSlot(): WeaponSlot {
  return { weapon: STARTING_PUNCH, progress: 0, ammo: 0 };
}

export const SLOT_COUNT = 9;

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
  facing: Direction;
  // Ângulo atual da mira em graus (zero à direita, sentido horário).
  aimAngle: number;
  // Para onde o rosto do boneco olha (be15): a mira que o navegador manda,
  // só para o desenho. Nenhuma regra lê este campo.
  lookAngle: number;
  slots: (WeaponSlot | null)[];
  selectedSlot: number;
  steps: number;
  // Quantas armas ficaram prontas (na compra ou ao terminar de construir).
  forges: number;
  punches: number;
  lastMoveAt: number;
  lastPunchAt: number;
};

// Projétil de arma de distância voando (be08): anda uma célula a cada
// `stepMs` na direção do disparo, até gastar `remaining` células.
export type Projectile = {
  id: number;
  ownerId: string;
  position: Position;
  direction: Direction;
  angle: number;
  remaining: number;
  stepMs: number;
  nextStepAt: number;
  weaponType: WeaponType;
  // A arma que disparou: alcance, impacto e explosão ao parar.
  weapon: Weapon;
};

// C4 plantado (be14): fica parado até o dono detonar (tecla F).
export type PlantedCharge = {
  id: number;
  ownerId: string;
  position: Position;
  // A arma que plantou: raio, forma e dano da explosão.
  weapon: Weapon;
};

export type Cave = {
  map: CaveMap;
  players: Map<string, CavePlayer>;
  projectiles: Projectile[];
  charges: PlantedCharge[];
  // Dano já levado pelas paredes de pé, por índice da célula (y * largura + x).
  wallDamage: Map<number, number>;
};

// Projétil que o jogador enxerga, em coordenadas da view.
export type VisibleProjectile = { x: number; y: number; direction: Direction; angle?: number; weaponType: WeaponType };

// O que a tela precisa para desenhar e animar um boneco.
export type SpriteState = {
  username: string;
  team: Team;
  facing: Direction;
  // Ângulo da mira, em graus: o rosto olha para lá (be15). Sem ele, o rosto
  // olha para `facing`.
  lookAngle?: number;
  // Nome e tipo da arma em uso, só se estiver pronta.
  weapon: string | null;
  weaponType: WeaponType | null;
  steps: number;
  punches: number;
  // Cresce a cada arma pronta: a tela faz o brilho roxo.
  forges: number;
};

export type VisiblePlayer = SpriteState & { x: number; y: number };

export type PlayerView = {
  rows: string[];
  // Célula do mapa no canto superior esquerdo da janela: com ela a tela sabe
  // a posição absoluta de cada quadrado (arte fixa por célula, área explorada).
  origin: Position;
  players: VisiblePlayer[];
  self: SpriteState;
  // Nome da arma de cada espaço (vazio = null).
  slots: (string | null)[];
  // Detalhes de cada espaço: progresso, preço, tipo e descrição.
  slotDetails: (SlotView | null)[];
  selectedSlot: number;
  points: number;
  team: Team;
  arrowAngle: number;
  aimAngle?: number;
  projectiles: VisibleProjectile[];
  // Paredes visíveis que já levaram golpe e seguem de pé, em coordenadas da view.
  cracks: Position[];
  // C4 plantados em células visíveis, em coordenadas da view (ausente = nenhum).
  charges?: Position[];
};
