export const TEAMS = ["vermelho", "azul"] as const;

export type Team = (typeof TEAMS)[number];

export type Player = {
  id: string;
  username: string;
  team: Team | null;
};

export type RoomSnapshot = {
  players: Player[];
};

export type RoomError = "USERNAME_INVALIDO" | "USERNAME_EM_USO" | "TIME_CHEIO" | "JOGADOR_INEXISTENTE";

export type RoomResult<T> = { ok: true; value: T } | { ok: false; error: RoomError };
