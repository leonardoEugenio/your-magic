import type { HeardSound } from "@/app/types/sound";
import { z } from "zod";
import { SLOT_COUNT, type PlayerView } from "@/app/types/cave";
import { CHEAT_IDS } from "@/app/types/cheats";
import type { NoticeCode } from "@/app/types/notice";
import { SHOP_ITEM_IDS } from "@/app/types/shop";
import { BUILDABLE_TYPES, TOWER_DIRECTIONS } from "@/app/types/structure";
import type { BuildResult } from "@/app/game/structures";
import type { SlotStatus } from "@/app/types/weapon";
import { PROMPT_MAX_LENGTH, PROMPT_MIN_LENGTH } from "@/app/lib/weapon-schema";
import { TEAMS, type Player, type RoomError, type RoomSnapshot } from "@/app/types/room";

export const clientMessageSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("join"), username: z.string() }),
  z.object({ type: z.literal("chooseTeam"), team: z.enum(TEAMS) }),
  // Um passo de movimento livre (be15): direção em cada eixo e o número do pedido.
  z.object({
    type: z.literal("move"),
    dx: z.number().int().min(-1).max(1),
    dy: z.number().int().min(-1).max(1),
    seq: z.number().int().min(0),
  }),
  z.object({ type: z.literal("attack"), angle: z.number().finite().min(-180).max(180), special: z.boolean().optional() }),
  // Mira do mouse (be15): só vira o rosto do boneco, para os outros verem.
  z.object({ type: z.literal("aim"), angle: z.number().finite().min(-180).max(180) }),
  // Botão direito com luneta (sniper, pistola, binóculo): começa ou para de mirar.
  z.object({ type: z.literal("scope"), on: z.boolean() }),
  z.object({ type: z.literal("selectSlot"), slot: z.number().int().min(0).max(SLOT_COUNT - 1) }),
  z.object({ type: z.literal("cycleSlot"), delta: z.union([z.literal(1), z.literal(-1)]) }),
  z.object({ type: z.literal("reload") }),
  // Construção (fase A): tipo da peça e a célula do mapa; desmontar só a célula.
  z.object({ type: z.literal("build"), item: z.enum(BUILDABLE_TYPES), x: z.number().int(), y: z.number().int(), direction: z.enum(TOWER_DIRECTIONS).optional() }),
  z.object({ type: z.literal("dismantle"), x: z.number().int(), y: z.number().int() }),
  // Cheat de teste (só em desenvolvimento): liga ou desliga um deles.
  z.object({ type: z.literal("cheat"), id: z.enum(CHEAT_IDS), on: z.boolean() }),
  // Medição de ping: o servidor devolve o mesmo `t` na hora.
  z.object({ type: z.literal("ping"), t: z.number().finite() }),
  // Loja (be14): só o id do item vale. Preço e atributos que vierem junto são
  // descartados pelo Zod (objeto sem .strict()): o catálogo é do servidor.
  z.object({ type: z.literal("buyItem"), item: z.enum(SHOP_ITEM_IDS) }),
  // Tecla F: detona todos os C4 do jogador.
  z.object({ type: z.literal("detonate") }),
  // Renascer depois do tempo na lápide.
  z.object({ type: z.literal("respawn") }),
  z.object({
    type: z.literal("forgeWeapon"),
    prompt: z.string().trim().min(PROMPT_MIN_LENGTH).max(PROMPT_MAX_LENGTH),
  }),
]);

export type ClientMessage = z.infer<typeof clientMessageSchema>;

// Erros da forja: barra sem espaço livre, pedido anterior ainda em andamento
// ou IA que falhou (erro, demora, resposta inválida, sem chave).
// CONSTRUCAO_EM_ANDAMENTO: só uma arma em construção por vez (be08).
export type ForgeErrorCode = "SEM_ESPACO" | "FORJA_OCUPADA" | "FORJA_FALHOU" | "CONSTRUCAO_EM_ANDAMENTO";

export const FORGE_ERROR_MESSAGES: Record<ForgeErrorCode, string> = {
  SEM_ESPACO: "Sem espaço livre na barra",
  FORJA_OCUPADA: "Espere a IA terminar a arma anterior",
  FORJA_FALHOU: "Não foi possível criar a arma. Tente de novo.",
  CONSTRUCAO_EM_ANDAMENTO: "Termine a arma em construção primeiro",
};

// Recarga (tecla R) sem pontos de matéria suficientes.
export type AmmoErrorCode = "SEM_MATERIA" | "SEM_INDUSTRIAL";

export const AMMO_ERROR_MESSAGES: Record<AmmoErrorCode, string> = {
  SEM_MATERIA: "Sem matéria para munição",
  SEM_INDUSTRIAL: "Sem material industrial para munição",
};

// Compra na loja recusada: saldo menor que o preço ou barra cheia.
export type ShopErrorCode = "MATERIA_INSUFICIENTE" | "INDUSTRIAL_INSUFICIENTE" | "SEM_ESPACO";

export const SHOP_ERROR_MESSAGES: Record<ShopErrorCode, string> = {
  MATERIA_INSUFICIENTE: "Matéria insuficiente para comprar",
  INDUSTRIAL_INSUFICIENTE: "Material industrial insuficiente para comprar",
  SEM_ESPACO: FORGE_ERROR_MESSAGES.SEM_ESPACO,
};

// Construção recusada (a peça não é colocada nem cobrada).
export type BuildErrorCode = "MATERIA_INSUFICIENTE" | "FORA_DA_BASE" | "LONGE_DEMAIS" | "CELULA_OCUPADA" | "NO_TELHADO" | "DENTRO_DA_CASA" | "TORRE_ATRAS_DO_MURO";

export const BUILD_ERROR_MESSAGES: Record<BuildErrorCode, string> = {
  MATERIA_INSUFICIENTE: "Matéria insuficiente para construir",
  FORA_DA_BASE: "Só dá para construir na área da sua base",
  LONGE_DEMAIS: "Chegue mais perto para construir",
  CELULA_OCUPADA: "Não dá para construir aí",
  NO_TELHADO: "Do telhado não dá para construir",
  DENTRO_DA_CASA: "Não dá para construir dentro da casa",
  TORRE_ATRAS_DO_MURO: "A torre de vigia fica no lugar de um muro, não atrás dele",
};

// Resultado da construção que vira aviso na tela.
export const BUILD_ERROR_CODE: Partial<Record<BuildResult, BuildErrorCode>> = {
  "no-matter": "MATERIA_INSUFICIENTE",
  "out-of-base": "FORA_DA_BASE",
  "too-far": "LONGE_DEMAIS",
  occupied: "CELULA_OCUPADA",
  "on-roof": "NO_TELHADO",
  "in-house": "DENTRO_DA_CASA",
  "behind-wall": "TORRE_ATRAS_DO_MURO",
};

export type ServerErrorCode = RoomError | ForgeErrorCode | AmmoErrorCode | ShopErrorCode | BuildErrorCode | "MENSAGEM_INVALIDA";

export type ServerMessage =
  | { type: "joined"; player: Player }
  | { type: "room"; room: RoomSnapshot }
  | { type: "view"; view: PlayerView }
  | { type: "pong"; t: number }
  // Aviso da mineradora e da bateria (o texto e o som ficam na tela).
  | { type: "notice"; code: NoticeCode }
  // be29: sons do mundo que o jogador ouve (já filtrados pelo alcance), com a posição relativa a ele.
  | { type: "sounds"; sounds: HeardSound[] }
  | { type: "forgeResult"; slot: number; status: SlotStatus }
  // `detail`: erro da API da IA (só em FORJA_FALHOU), mostrado num toast.
  | { type: "error"; code: ServerErrorCode; message: string; detail?: string };

function sameSight(a: string[], b: string[]) {
  return a === b || (a.length === b.length && a.every((row, y) => row === b[y]));
}

// Servidor (be20): a visão do mapa só vai quando mudou desde a última enviada.
export function omitUnchangedSight(view: PlayerView, lastSent: string[] | undefined): PlayerView {
  if (!view.sightRows || !lastSent || !sameSight(view.sightRows, lastSent)) return view;
  return { ...view, sightRows: undefined };
}

// Tela (be20): view sem a visão do mapa reaproveita a última recebida.
export function withLastSight(view: PlayerView, lastReceived: string[] | undefined): PlayerView {
  if (view.sightRows || !lastReceived) return view;
  return { ...view, sightRows: lastReceived };
}

export function parseClientMessage(raw: string): ClientMessage | null {
  try {
    const result = clientMessageSchema.safeParse(JSON.parse(raw));
    return result.success ? result.data : null;
  } catch {
    return null;
  }
}
