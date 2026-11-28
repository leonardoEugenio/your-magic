import { z } from "zod";
import { DIRECTIONS, SLOT_COUNT, type PlayerView } from "@/app/types/cave";
import type { SlotStatus } from "@/app/types/weapon";
import { PROMPT_MAX_LENGTH, PROMPT_MIN_LENGTH } from "@/app/lib/weapon-schema";
import { TEAMS, type Player, type RoomError, type RoomSnapshot } from "@/app/types/room";

export const clientMessageSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("join"), username: z.string() }),
  z.object({ type: z.literal("chooseTeam"), team: z.enum(TEAMS) }),
  z.object({ type: z.literal("move"), direction: z.enum(DIRECTIONS) }),
  z.object({ type: z.literal("attack"), angle: z.number().finite().min(-180).max(180) }),
  z.object({ type: z.literal("selectSlot"), slot: z.number().int().min(0).max(SLOT_COUNT - 1) }),
  z.object({ type: z.literal("cycleSlot"), delta: z.union([z.literal(1), z.literal(-1)]) }),
  z.object({ type: z.literal("reload") }),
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
export type AmmoErrorCode = "SEM_MATERIA";

export const AMMO_ERROR_MESSAGES: Record<AmmoErrorCode, string> = {
  SEM_MATERIA: "Sem matéria para munição",
};

export type ServerErrorCode = RoomError | ForgeErrorCode | AmmoErrorCode | "MENSAGEM_INVALIDA";

export type ServerMessage =
  | { type: "joined"; player: Player }
  | { type: "room"; room: RoomSnapshot }
  | { type: "view"; view: PlayerView }
  | { type: "forgeResult"; slot: number; status: SlotStatus }
  // `detail`: erro da API da IA (só em FORJA_FALHOU), mostrado num toast.
  | { type: "error"; code: ServerErrorCode; message: string; detail?: string };

export function parseClientMessage(raw: string): ClientMessage | null {
  try {
    const result = clientMessageSchema.safeParse(JSON.parse(raw));
    return result.success ? result.data : null;
  } catch {
    return null;
  }
}
