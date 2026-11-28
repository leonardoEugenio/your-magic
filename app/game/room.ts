import { z } from "zod";
import type { Player, RoomError, RoomResult, RoomSnapshot, Team } from "@/app/types/room";

export const MAX_PLAYERS_PER_TEAM = 5;

export const usernameSchema = z.string().regex(/^[A-Za-z0-9_]{3,16}$/);

export const ROOM_ERROR_MESSAGES: Record<RoomError, string> = {
  USERNAME_INVALIDO: "Username deve ter de 3 a 16 caracteres (letras, números ou _)",
  USERNAME_EM_USO: "Este username já está em uso",
  TIME_CHEIO: "Time cheio",
  JOGADOR_INEXISTENTE: "Jogador não está na sala",
};

export type Room = {
  players: Map<string, Player>;
};

export function createRoom(): Room {
  return { players: new Map() };
}

function fail(error: RoomError): RoomResult<never> {
  return { ok: false, error };
}

function isUsernameTaken(room: Room, username: string): boolean {
  const wanted = username.toLowerCase();
  return [...room.players.values()].some((player) => player.username.toLowerCase() === wanted);
}

function countTeam(room: Room, team: Team): number {
  return [...room.players.values()].filter((player) => player.team === team).length;
}

export function joinRoom(room: Room, username: string, playerId: string): RoomResult<Player> {
  if (!usernameSchema.safeParse(username).success) return fail("USERNAME_INVALIDO");
  if (isUsernameTaken(room, username)) return fail("USERNAME_EM_USO");

  const player: Player = { id: playerId, username, team: null };
  room.players.set(playerId, player);
  return { ok: true, value: { ...player } };
}

export function chooseTeam(room: Room, playerId: string, team: Team): RoomResult<Player> {
  const player = room.players.get(playerId);
  if (!player) return fail("JOGADOR_INEXISTENTE");
  if (player.team === team) return { ok: true, value: { ...player } };
  if (countTeam(room, team) >= MAX_PLAYERS_PER_TEAM) return fail("TIME_CHEIO");

  player.team = team;
  return { ok: true, value: { ...player } };
}

export function leaveRoom(room: Room, playerId: string): void {
  room.players.delete(playerId);
}

export function roomSnapshot(room: Room): RoomSnapshot {
  return { players: [...room.players.values()].map((player) => ({ ...player })) };
}
