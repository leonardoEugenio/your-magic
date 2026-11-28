"use client";

import Image from "next/image";
import type { Player, RoomSnapshot, Team } from "@/app/types/room";
import { MAX_PLAYERS_PER_TEAM } from "@/app/game/room";

type TeamBoardProps = {
  player: Player | null;
  room: RoomSnapshot;
  error: string | null;
  canChooseTeam?: boolean;
  onChooseTeam: (team: Team) => void;
};

const byTeam = (room: RoomSnapshot, team: Team | null) => room.players.filter((member) => member.team === team);

const teamDetails: Record<Team, { title: string }> = {
  vermelho: {
    title: "Time Vermelho",
  },
  azul: {
    title: "Time Azul",
  },
};

function TeamCard({ team, players, canChooseTeam, onChooseTeam }: { team: Team; players: Player[]; canChooseTeam: boolean; onChooseTeam: (team: Team) => void }) {
  const details = teamDetails[team];
  const full = players.length >= MAX_PLAYERS_PER_TEAM;
  const red = team === "vermelho";
  const flagImage = red ? "/images/bandeira-vermelha.png" : "/images/bandeira-azul.png";

  return (
    <section
      aria-label={details.title}
      className={`group flex min-h-[390px] min-w-0 flex-1 flex-col items-center justify-end gap-4 rounded-[2rem] border-2 bg-cave-panel/80 px-5 py-6 text-center shadow-[0_0_24px_rgba(0,0,0,0.3)] transition duration-200 hover:-translate-y-1 hover:bg-cave-panel ${red ? "border-red-500 shadow-red-950/40 hover:shadow-[0_0_28px_rgba(244,63,94,0.3)]" : "border-blue-500 shadow-blue-950/40 hover:shadow-[0_0_28px_rgba(59,130,246,0.3)]"}`}
    >
      <div aria-hidden="true" className="relative mb-1 h-44 w-full max-w-[280px] transition duration-200 group-hover:scale-105 sm:h-48">
        <Image src={flagImage} alt="" fill sizes="(max-width: 640px) 70vw, 280px" loading="eager" className="object-contain" />
      </div>
      <h2 className={`text-2xl font-extrabold drop-shadow-[0_0_8px_currentColor] ${red ? "text-red-300" : "text-blue-300"}`}>{details.title}</h2>
      <p className="flex items-center gap-2 text-violet-200" aria-label={`${players.length} de ${MAX_PLAYERS_PER_TEAM} jogadores`}>
        <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5 fill-current"><path d="M16 11a4 4 0 1 0-3.9-4.9A5 5 0 0 1 14 10c0 .3 0 .7-.1 1H16ZM8 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm8 1c-1.1 0-2.1.2-3 .6A6 6 0 0 1 15 18v2h7v-2c0-2.8-2.7-5-6-5ZM8 14c-3.3 0-6 1.8-6 4v2h12v-2c0-2.2-2.7-4-6-4Z" /></svg>
        <span>{players.length} jogadores</span>
      </p>
      <ul aria-label={details.title} className="flex min-h-5 flex-wrap justify-center gap-x-2 text-xs text-violet-200/80">
        {players.map((member) => <li key={member.id}>{member.username}</li>)}
      </ul>
      <button
        type="button"
        aria-label={full ? `${details.title} cheio` : `Entrar no ${red ? "Vermelho" : "Azul"}`}
        onClick={() => onChooseTeam(team)}
        disabled={full || !canChooseTeam}
        className={`mt-1 flex min-h-14 w-full items-center justify-center gap-3 rounded-2xl border-2 px-4 py-3 text-lg font-bold text-white shadow-lg transition hover:brightness-125 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white active:translate-y-0.5 disabled:cursor-not-allowed disabled:grayscale disabled:opacity-50 ${red ? "border-rose-400 bg-gradient-to-b from-rose-500 to-red-700 shadow-red-950/50" : "border-sky-400 bg-gradient-to-b from-sky-500 to-blue-700 shadow-blue-950/50"}`}
      >
        {full ? "Time cheio" : "Entrar no time"}<span aria-hidden="true">→</span>
      </button>
    </section>
  );
}

export function TeamBoard({ player, room, error, canChooseTeam = true, onChooseTeam }: TeamBoardProps) {
  return (
    <div className="flex w-full max-w-3xl flex-col gap-5">
      {player && (
        <>
          <h1 className="text-center text-3xl font-extrabold tracking-tight text-white drop-shadow-[0_0_12px_rgba(192,132,252,0.8)]">Escolha seu time</h1>
          <p className="text-center text-violet-200">Bem-vindo, <strong className="text-white">{player.username}</strong>! Onde você vai lutar?</p>
        </>
      )}
      {error && (
        <p role="alert" className="rounded-lg border border-red-400/70 bg-red-950/70 px-4 py-2 text-center text-red-200">
          {error}
        </p>
      )}
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 sm:gap-6">
        <TeamCard team="vermelho" players={byTeam(room, "vermelho")} canChooseTeam={canChooseTeam} onChooseTeam={onChooseTeam} />
        <TeamCard team="azul" players={byTeam(room, "azul")} canChooseTeam={canChooseTeam} onChooseTeam={onChooseTeam} />
      </div>
    </div>
  );
}
