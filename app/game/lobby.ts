import { MAX_PLAYERS_PER_TEAM, usernameSchema } from "@/app/game/room";
import { TEAMS, type Team } from "@/app/types/room";
import { DEFAULT_SKIN, type SkinId } from "@/app/game/skins";
import { DEFAULT_LOOT_RULE, type LootRule } from "@/app/types/loot";

// Salas (lobby). Cada sala tem um código de 5 letras para chamar os amigos, um nome,
// um anfitrião (quem criou; se ele sair, passa para o próximo) e pode ser pública
// (aparece na lista de salas abertas) ou privada (só com o código e a senha).
// No lobby cada um escolhe o time; o anfitrião começa a partida. Durante a partida
// dá para entrar (cai no time com menos gente). No fim, todos voltam para o lobby.

export const MAX_PLAYERS = MAX_PLAYERS_PER_TEAM * 2;
export const ROOM_NAME_MAX = 24;
export const PASSWORD_MAX = 20;
// Sem letras que se confundem (O e 0, I e 1).
const CODE_LETTERS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
export const CODE_LENGTH = 5;
// be42: quantas bandeiras um time captura para vencer. O anfitrião escolhe ao criar a sala.
export const CAPTURE_GOALS = [1, 3, 5] as const;
export type CaptureGoal = (typeof CAPTURE_GOALS)[number];
export const DEFAULT_CAPTURE_GOAL: CaptureGoal = 3;

export type LobbyPlayer = { id: string; username: string; team: Team; skin: SkinId };
export type Lobby = {
  code: string;
  name: string;
  hostId: string;
  isPrivate: boolean;
  password?: string;
  capturesToWin: CaptureGoal;
  // be56: o que se perde ao morrer; vale a sala inteira.
  lootRule: LootRule;
  players: Map<string, LobbyPlayer>;
  phase: "lobby" | "playing";
};

export type LobbyError = "SALA_INEXISTENTE" | "SENHA_ERRADA" | "SALA_CHEIA" | "USERNAME_INVALIDO" | "USERNAME_EM_USO" | "TIME_CHEIO" | "SO_ANFITRIAO" | "SENHA_OBRIGATORIA";

export const LOBBY_ERROR_MESSAGES: Record<LobbyError, string> = {
  SALA_INEXISTENTE: "Não existe sala com esse código",
  SENHA_ERRADA: "Senha errada",
  SALA_CHEIA: "A sala está cheia",
  USERNAME_INVALIDO: "Nome de 3 a 16 letras, números ou _",
  USERNAME_EM_USO: "Já tem alguém com esse nome na sala",
  TIME_CHEIO: "Esse time está cheio",
  SO_ANFITRIAO: "Só o anfitrião pode começar",
  SENHA_OBRIGATORIA: "Sala privada precisa de senha",
};

export function newCode(taken: (code: string) => boolean, random: () => number = Math.random): string {
  for (;;) {
    const code = Array.from({ length: CODE_LENGTH }, () => CODE_LETTERS[Math.floor(random() * CODE_LETTERS.length)]).join("");
    if (!taken(code)) return code;
  }
}

const count = (lobby: Lobby, team: Team) => [...lobby.players.values()].filter((player) => player.team === team).length;
// O time com menos gente (empate: vermelho).
const lighterTeam = (lobby: Lobby): Team => (count(lobby, "azul") < count(lobby, "vermelho") ? "azul" : "vermelho");

type Result<T> = { ok: true; value: T } | { ok: false; error: LobbyError };

export function createLobby(code: string, host: { id: string; username: string }, options: { name: string; isPrivate: boolean; password?: string; capturesToWin?: CaptureGoal; lootRule?: LootRule }): Result<Lobby> {
  if (!usernameSchema.safeParse(host.username).success) return { ok: false, error: "USERNAME_INVALIDO" };
  const password = options.password?.trim();
  if (options.isPrivate && !password) return { ok: false, error: "SENHA_OBRIGATORIA" };
  const name = options.name.trim().slice(0, ROOM_NAME_MAX) || `Sala de ${host.username}`;
  const lobby: Lobby = { code, name, hostId: host.id, isPrivate: options.isPrivate, ...(options.isPrivate && { password }), capturesToWin: options.capturesToWin ?? DEFAULT_CAPTURE_GOAL, lootRule: options.lootRule ?? DEFAULT_LOOT_RULE, players: new Map(), phase: "lobby" };
  lobby.players.set(host.id, { ...host, team: "vermelho", skin: DEFAULT_SKIN });
  return { ok: true, value: lobby };
}

// Entra na sala (pelo código ou pela lista). Privada: a senha tem que bater.
export function joinLobby(lobby: Lobby, player: { id: string; username: string }, password?: string): Result<LobbyPlayer> {
  if (!usernameSchema.safeParse(player.username).success) return { ok: false, error: "USERNAME_INVALIDO" };
  if (lobby.isPrivate && password?.trim() !== lobby.password) return { ok: false, error: "SENHA_ERRADA" };
  if (lobby.players.size >= MAX_PLAYERS) return { ok: false, error: "SALA_CHEIA" };
  const wanted = player.username.toLowerCase();
  if ([...lobby.players.values()].some((other) => other.username.toLowerCase() === wanted)) return { ok: false, error: "USERNAME_EM_USO" };
  const joined = { ...player, team: lighterTeam(lobby), skin: DEFAULT_SKIN };
  lobby.players.set(player.id, joined);
  return { ok: true, value: joined };
}

export function setLobbyTeam(lobby: Lobby, playerId: string, team: Team): Result<LobbyPlayer> {
  const player = lobby.players.get(playerId);
  if (!player) return { ok: false, error: "SALA_INEXISTENTE" };
  if (player.team !== team && count(lobby, team) >= MAX_PLAYERS_PER_TEAM) return { ok: false, error: "TIME_CHEIO" };
  player.team = team;
  return { ok: true, value: player };
}

export function setLobbySkin(lobby: Lobby, playerId: string, skin: SkinId): Result<LobbyPlayer> {
  const player = lobby.players.get(playerId);
  if (!player) return { ok: false, error: "SALA_INEXISTENTE" };
  player.skin = skin;
  return { ok: true, value: player };
}

// Sai da sala. Se era o anfitrião, o próximo que entrou vira anfitrião. Devolve true se a sala ficou vazia.
export function leaveLobby(lobby: Lobby, playerId: string): boolean {
  lobby.players.delete(playerId);
  if (lobby.hostId === playerId) lobby.hostId = lobby.players.keys().next().value ?? "";
  return lobby.players.size === 0;
}

// O que a lista de salas abertas mostra (sem senha, sem ids).
export function lobbySummary(lobby: Lobby) {
  const host = lobby.players.get(lobby.hostId)?.username ?? "";
  return { code: lobby.code, name: lobby.name, host, players: lobby.players.size, max: MAX_PLAYERS, playing: lobby.phase === "playing", teams: Object.fromEntries(TEAMS.map((team) => [team, count(lobby, team)])) as Record<Team, number> };
}

// O que cada jogador da sala vê no lobby.
export function lobbyView(lobby: Lobby, you: string) {
  return {
    code: lobby.code,
    name: lobby.name,
    isPrivate: lobby.isPrivate,
    capturesToWin: lobby.capturesToWin,
    lootRule: lobby.lootRule,
    phase: lobby.phase,
    you,
    hostId: lobby.hostId,
    players: [...lobby.players.values()].map((player) => ({ ...player })),
  };
}

export type RoomSummary = ReturnType<typeof lobbySummary>;
export type LobbyView = ReturnType<typeof lobbyView>;
