import { punchValues } from "@/app/lib/weapon-schema";
import type { Team } from "@/app/types/room";
import type { Structure, VisibleStructure } from "@/app/types/structure";
import type { SlotView, Weapon, WeaponSlot, WeaponType } from "@/app/types/weapon";

export const MAP_WIDTH = 100;
export const MAP_HEIGHT = 60;
export const VIEW_WIDTH = 21;
export const VIEW_HEIGHT = 15;
// Passos guardados: pedidos que chegam juntos pela rede (atraso variável)
// ainda andam, sem deixar ninguém andar mais rápido que o ritmo na média.
export const MOVE_BURST_STEPS = 4;
// Até onde o jogador enxerga, em células, do centro dele (distância em linha reta).
export const VISION_RADIUS = 7;
// Vida de cada parede: cada golpe tira o dano da arma (no mínimo 1). O soco
// (dano 1) quebra em dois golpes — é isso que dá o ritmo de cavar.
export const WALL_HEALTH = 2;
// Vida de cada jogador (be15). Chegou a 0, renasce na base com a vida cheia.
export const MAX_HEALTH = 100;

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
  // Célula onde o centro do boneco está: é ela que as regras usam (visão,
  // golpe, tiro, C4).
  position: Position;
  // Posição contínua do centro, em células (movimento livre).
  exact: { x: number; y: number };
  // Andar: 0 no chão, 1 em cima do telhado da casa (sobe e desce pela escada).
  floor: number;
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
  // Passos guardados (até MOVE_BURST_STEPS), repostos com o tempo.
  moveTokens: number;
  // Distância andada desde a última troca de pernas (anima o andar).
  walked: number;
  // Último pedido de passo processado: o navegador corrige a previsão a partir dele.
  inputSeq: number;
  lastPunchAt: number;
  // Vida atual (0 a MAX_HEALTH; pode ter casas decimais, ex.: 66,6).
  health: number;
  // Quantos dashes deu (Espada/Picareta): a tela anima a cada mudança.
  dashes: number;
  // Direção do último dash em graus (múltiplo de 45°: reta ou diagonal).
  dashAngle?: number;
  // Antes disso não dispara: trava depois de recarregar (Pistola, be15).
  reloadReadyAt: number;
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
  // Disparado do telhado: passa por cima das paredes e não quebra blocos.
  fromRoof?: boolean;
};

// C4 plantado (be14): fica parado até o dono detonar (tecla F).
export type PlantedCharge = {
  id: number;
  ownerId: string;
  position: Position;
  // A arma que plantou: raio, forma e dano da explosão.
  weapon: Weapon;
};

// Explosão de C4 recente (be15): a tela solta partículas e treme por perto.
// Fica na caverna por pouco tempo (`at` = quando explodiu).
export type Explosion = { id: number; position: Position; radius: number; at: number };

export type Cave = {
  map: CaveMap;
  players: Map<string, CavePlayer>;
  projectiles: Projectile[];
  charges: PlantedCharge[];
  // Dano já levado pelas paredes de pé, por índice da célula (y * largura + x).
  wallDamage: Map<number, number>;
  explosions: Explosion[];
  // Construções, por índice da célula (app/game/structures.ts).
  structures: Map<number, Structure>;
  // Casa inicial de cada time, em volta da bandeira (app/game/house.ts).
  houses: House[];
};

// Casa (fase B): quadrado de `size` células com canto em (x, y), paredes na
// borda, porta e escada para o andar de cima (o telhado).
export type House = { team: Team; x: number; y: number; size: number; door: Position; stairs: Position };

// Projétil que o jogador enxerga, em coordenadas da view.
// `weapon`: nome da arma que disparou (a tela desenha a bala da Pistola diferente da flecha).
export type VisibleProjectile = { x: number; y: number; direction: Direction; angle?: number; weaponType: WeaponType; weapon?: string };

// Explosão que o jogador enxerga, em coordenadas da view (`id` = cada explosão anima uma vez).
export type VisibleExplosion = { id: number; x: number; y: number; radius: number };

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
  // Vida atual (0 a MAX_HEALTH) e nº de dashes (a tela anima a cada mudança).
  health: number;
  dashes: number;
  // Direção do último dash em graus (o rastro e o corte seguem ela, inclusive na diagonal).
  dashAngle?: number;
};

// x, y: célula na janela · at: posição contínua no mapa (movimento livre).
export type VisiblePlayer = SpriteState & { x: number; y: number; at?: { x: number; y: number }; floor?: number };

export type PlayerView = {
  rows: string[];
  // Célula do mapa no canto superior esquerdo da janela: com ela a tela sabe
  // a posição absoluta de cada quadrado (arte fixa por célula, área explorada).
  origin: Position;
  players: VisiblePlayer[];
  self: SpriteState;
  // Posição contínua do próprio boneco no mapa e o último pedido de passo
  // processado (para corrigir a previsão do navegador).
  selfAt?: { x: number; y: number };
  inputSeq?: number;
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
  // Construções à vista (coordenadas da view) e a área onde o time pode construir.
  structures?: VisibleStructure[];
  base?: { x: number; y: number; radius: number };
  // Casas (mapa) e o andar do próprio boneco (fase B).
  houses?: House[];
  selfFloor?: number;
  // C4 plantados em células visíveis, em coordenadas da view (ausente = nenhum).
  charges?: Position[];
  // Explosões recentes em células visíveis (ausente = nenhuma).
  explosions?: VisibleExplosion[];
};
