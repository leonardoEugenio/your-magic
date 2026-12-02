"use client";

import type { RosterEntry } from "@/app/types/cave";
import type { Team } from "@/app/types/room";

const TEAM_NAME: Record<Team, string> = { vermelho: "Vermelho", azul: "Azul" };
const TEAM_COLOR: Record<Team, string> = { vermelho: "text-red-400", azul: "text-sky-400" };
const COLUMNS = ["Nome", "Time", "Abates", "Mortes", "Capturas", "Ping"];

// be44 (AC-448): tabela da sala, ao lado do menu do Esc. Um jogador por linha, na ordem do servidor
// (rosterView); a linha de quem olha vem destacada e o time na cor dele. Sem ping medido: "–".
export function RosterTable({ roster, self }: { roster: RosterEntry[]; self: string }) {
  return (
    <table aria-label="Jogadores da sala" className="w-full border-collapse text-left text-sm sm:text-base">
      <thead>
        <tr className="border-b-[3px] border-[#1c1326] text-xs uppercase tracking-wider text-cave-gold">
          {COLUMNS.map((column) => (
            <th key={column} scope="col" className="px-2 py-1 font-black">
              {column}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {roster.map((player) => {
          const isSelf = player.username === self;
          return (
            <tr key={player.username} data-self={isSelf ? "true" : undefined} className={`border-b border-[#1c1326]/70 ${isSelf ? "bg-cave-gold/20 font-bold text-white" : "bg-black/30"}`}>
              <td className="max-w-[10rem] truncate px-2 py-1">{player.username}</td>
              <td className={`px-2 py-1 font-bold ${TEAM_COLOR[player.team]}`}>{TEAM_NAME[player.team]}</td>
              <td className="px-2 py-1 tabular-nums">{player.kills}</td>
              <td className="px-2 py-1 tabular-nums">{player.deaths}</td>
              <td className="px-2 py-1 tabular-nums">{player.captures}</td>
              <td className="px-2 py-1 tabular-nums">{player.ping === undefined ? "–" : `${player.ping} ms`}</td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}
