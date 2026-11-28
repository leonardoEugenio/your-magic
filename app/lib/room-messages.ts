import { z } from "zod";
import { DIRECTIONS, type PlayerView } from "@/app/types/cave";
import { TEAMS, type Player, type RoomError, type RoomSnapshot } from "@/app/types/room";

export const clientMessageSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("join"), username: z.string() }),
  z.object({ type: z.literal("chooseTeam"), team: z.enum(TEAMS) }),
  z.object({ type: z.literal("move"), direction: z.enum(DIRECTIONS) }),
]);

export type ClientMessage = z.infer<typeof clientMessageSchema>;

export type ServerErrorCode = RoomError | "MENSAGEM_INVALIDA";

export type ServerMessage =
  | { type: "joined"; player: Player }
  | { type: "room"; room: RoomSnapshot }
  | { type: "view"; view: PlayerView }
  | { type: "error"; code: ServerErrorCode; message: string };

export function parseClientMessage(raw: string): ClientMessage | null {
  try {
    const result = clientMessageSchema.safeParse(JSON.parse(raw));
    return result.success ? result.data : null;
  } catch {
    return null;
  }
}
