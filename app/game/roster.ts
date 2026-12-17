import { realPlayers } from "@/app/game/dummy";
import type { Cave, CavePlayer, RosterEntry } from "@/app/types/cave";

// be44: placar de jogadores da sala (tabela ao lado do menu do Esc). O servidor conta abates,
// mortes e capturas de cada jogador e guarda o último ping que o navegador dele informou.

type Stat = "kills" | "deaths" | "captures";

export function countStat(player: CavePlayer, stat: Stat): void {
  player[stat] = (player[stat] ?? 0) + 1;
}

// Um inimigo morreu pelas mãos de `killer` (ou da torreta dele): abate para um, morte para o outro.
// Sem quem matou (mina, queda), só a morte conta.
export function countDeath(target: CavePlayer, killer: CavePlayer | undefined): void {
  countStat(target, "deaths");
  if (killer && killer.id !== target.id && killer.team !== target.team) countStat(killer, "kills");
}

// O ping vem do navegador: só aceita um número de ms razoável.
export function reportPing(player: CavePlayer, ms: number): void {
  if (Number.isFinite(ms) && ms >= 0 && ms <= 60_000) player.ping = Math.round(ms);
}

const TEAM_ORDER = { vermelho: 0, azul: 1 } as const;

// Todos os jogadores da sala: o vermelho primeiro; no time, mais capturas e depois mais abates em cima.
export function rosterView(cave: Cave): RosterEntry[] {
  return realPlayers(cave)
    .map((player) => ({
      username: player.username,
      team: player.team,
      kills: player.kills ?? 0,
      deaths: player.deaths ?? 0,
      captures: player.captures ?? 0,
      ...(player.ping !== undefined && { ping: player.ping }),
    }))
    .sort((a, b) => TEAM_ORDER[a.team] - TEAM_ORDER[b.team] || b.captures - a.captures || b.kills - a.kills || a.username.localeCompare(b.username));
}
