import type { Team } from "@/app/types/room";
import type { TurretState, VisibleTurret } from "@/app/types/turret";

// Construções (fase A): peças de 1 célula que o time põe na área da própria
// base. Cada tipo tem uma chave de arte própria. Hoje o desenho é genérico, e
// depois cada chave ganha a sua textura, sem mexer nas regras.

export const STRUCTURE_TYPES = ["muro", "portao", "parede_casa", "porta", "escada", "torre", "torre_entrada", "torre_plataforma", "torreta", "armazem", "armazem_quebrado", "loja"] as const;
export type StructureType = (typeof STRUCTURE_TYPES)[number];
// O que o jogador pode construir (as peças da casa já vêm prontas).
// be39: a torreta entrou no menu de construção (antes era item da loja).
// O armazém não se constrói: já está quebrado na casa e se conserta (app/game/base-buildings.ts).
export const MENU_BUILD_TYPES = ["muro", "portao", "torre", "torreta"] as const satisfies readonly StructureType[];
export const BUILDABLE_TYPES = MENU_BUILD_TYPES;
export type BuildableType = (typeof BUILDABLE_TYPES)[number];

// Quem atravessa a peça: ninguém, só o próprio time (portão) ou todos (escada e a porta da
// casa, que fica aberta para o time inimigo entrar e pegar a bandeira).
export type Passable = "none" | "team" | "all";

// Vida das construções contada em C4 (be32): o C4 colado tira 100 de cada vez
// (app/game/charge.ts) e cabem 2 por célula (be31). O portão (200) cai com
// 2 C4 juntos; o muro (200) cai com 1, porque leva o dobro (be52, C4_WALL_FACTOR).
// a torre de vigia e a torreta (300), com 3; o armazém (500), com 5. A casa do time
// (paredes, porta, escada e loja) é indestrutível: a vida delas nunca baixa.
// O soco tira 0,5 por golpe e a picareta 2 (balanceamento geral: um muro leva 30 s de picareta).
// Balanceamento geral: derrubar uma peça com C4 custa de 1× a 2× o preço dela (contando 1 industrial como ~3 materiais).
// Na economia de ataque o C4 ficou mais barato (40 + 5 por 3 cargas) e a vida não mudou: invadir custa menos que isso.
export type StructureInfo = {
  name: string;
  // Materiais cobrados ao construir (saem do armazém do time); desmontar devolve metade (para baixo) ao armazém.
  cost: number;
  // Material industrial cobrado ao construir (be39, a torreta); desmontar não devolve.
  industrialCost?: number;
  health: number;
  passable: Passable;
  // Bloqueia a visão (muros e portas sim; escada não).
  blocksSight: boolean;
  art: string;
};

export const STRUCTURES: Record<StructureType, StructureInfo> = {
  muro: { name: "Muro", cost: 15, health: 200, passable: "none", blocksSight: true, art: "structure/muro" },
  portao: { name: "Portão", cost: 30, health: 200, passable: "team", blocksSight: true, art: "structure/portao" },
  // Casa inicial (fase B): já nasce em volta da bandeira; não se constrói.
  parede_casa: { name: "Parede da casa", cost: 0, health: 300, passable: "none", blocksSight: true, art: "structure/parede_casa" },
  porta: { name: "Porta", cost: 0, health: 200, passable: "all", blocksSight: true, art: "structure/porta" },
  escada: { name: "Escada", cost: 0, health: 300, passable: "all", blocksSight: false, art: "structure/escada" },
  // Torre de Vigia (2 blocos): "torre" é só a peça do menu de construir (preço e vida de
  // quem a ergue); no mapa ela vira duas células, a entrada e a plataforma.
  torre: { name: "Torre de Vigia", cost: 50, health: 300, passable: "none", blocksSight: true, art: "structure/torre_plataforma" },
  // Entrada: só o próprio time passa, e entrar nela sobe para a plataforma. Não tapa a visão.
  torre_entrada: { name: "Torre de Vigia (entrada)", cost: 0, health: 300, passable: "team", blocksSight: false, art: "structure/torre_entrada" },
  // Plataforma, junto do muro: de baixo é um bloco sólido; de cima, onde se fica.
  torre_plataforma: { name: "Torre de Vigia", cost: 0, health: 300, passable: "none", blocksSight: true, art: "structure/torre_plataforma" },
  // be39: a torreta custa materiais + industrial (do armazém); desmontar devolve metade dos materiais (ASM-277).
  // Balanceamento geral: 100 + 20 → 120 + 25 e vida 200 → 300 (cai com 3 C4). Não tapa a visão (ASM-279).
  // Armazém (um por time): guarda os materiais e as munições da base. Já está quebrado dentro da casa e se
  // conserta com F (o preço fica em app/game/base-buildings.ts). Quebrado por inimigo, o time perde tudo o
  // que havia nele e ele volta a quebrado.
  armazem: { name: "Armazém", cost: 0, health: 500, passable: "none", blocksSight: false, art: "structure/armazem" },
  // O armazém por consertar: não guarda nada e ninguém o quebra.
  armazem_quebrado: { name: "Armazém quebrado", cost: 0, health: 500, passable: "none", blocksSight: false, art: "structure/armazem_quebrado" },
  // Loja da casa: já nasce pronta no cômodo, ninguém a constrói nem a quebra. F perto dela abre a loja.
  loja: { name: "Loja", cost: 0, health: 300, passable: "none", blocksSight: false, art: "structure/loja" },
  torreta: { name: "Torreta", cost: 120, industrialCost: 25, health: 300, passable: "none", blocksSight: false, art: "structure/torreta" },
};

// Balanceamento geral: quantas peças de cada grupo um time pode ter de pé ao mesmo tempo.
// Sem limite, dava para erguer 10 camadas de muro no quintal e fechar a base para sempre.
export const TEAM_LIMITS: { types: readonly StructureType[]; max: number }[] = [
  { types: ["muro", "portao"], max: 60 },
  { types: ["torreta"], max: 3 },
];

// O time já tem de pé o máximo de peças do grupo desta? (Peça sem grupo não tem limite.)
export function atTeamLimit(pieces: Iterable<Structure>, team: Team, type: StructureType): boolean {
  const group = TEAM_LIMITS.find((limit) => limit.types.includes(type));
  return !!group && [...pieces].filter((piece) => piece.team === team && group.types.includes(piece.type)).length >= group.max;
}

// Peças de parede: a torre de vigia não pode ficar atrás delas (ela fica no lugar de um muro).
export const isWallPiece = (type: StructureType) => type === "muro" || type === "portao" || type === "parede_casa" || type === "porta";

// As duas células da torre: quem anda no andar de cima pisa nelas.
export const isTowerCell = (type: StructureType) => type === "torre_entrada" || type === "torre_plataforma";

// Lados para onde a torre se estende a partir da entrada (a tecla R gira).
export const TOWER_DIRECTIONS = ["right", "down", "left", "up"] as const;
export type TowerDirection = (typeof TOWER_DIRECTIONS)[number];
export const TOWER_STEP: Record<TowerDirection, { x: number; y: number }> = {
  right: { x: 1, y: 0 },
  down: { x: 0, y: 1 },
  left: { x: -1, y: 0 },
  up: { x: 0, y: -1 },
};

// Meio-lado (em células) do quadrado em volta da própria bandeira onde o time pode construir.
export const BASE_BUILD_RADIUS = 14;

// A célula está dentro do quadrado de construção da bandeira?
export function inBuildArea(flag: { x: number; y: number }, x: number, y: number, radius = BASE_BUILD_RADIUS): boolean {
  return Math.abs(x - flag.x) <= radius && Math.abs(y - flag.y) <= radius;
}
// Até onde o jogador alcança para construir ou desmontar, do centro dele.
export const BUILD_REACH = 4;

// `indestructible` (be33): as quinas e a escada da casa não levam dano nem se desmontam.
// `mate` (torre): o índice da outra célula da torre; cair uma derruba as duas.
// `turret` (be39): o estado da torreta (ângulo, munição, alvo).
export type Structure = { type: StructureType; team: Team; health: number; ownerId: string; indestructible?: boolean; mate?: number; turret?: TurretState };

// Quem do time `team` atravessa uma peça do time `owner`.
export function passes(type: StructureType, owner: Team, team: Team): boolean {
  const { passable } = STRUCTURES[type];
  return passable === "all" || (passable === "team" && owner === team);
}

// O que a tela recebe de cada construção à vista (coordenadas da view).
export type VisibleStructure = { x: number; y: number; type: StructureType; team: Team; health: number; turret?: VisibleTurret };
