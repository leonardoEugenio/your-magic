"use client";

import type { Player, RoomSnapshot, Team } from "@/app/types/room";

type TeamBoardProps = {
  player: Player;
  room: RoomSnapshot;
  error: string | null;
  onChooseTeam: (team: Team) => void;
};

type ColumnProps = {
  title: string;
  players: Player[];
  className: string;
};

function Column({ title, players, className }: ColumnProps) {
  return (
    <section className={`flex flex-1 flex-col gap-2 rounded border p-4 ${className}`}>
      <h2 className="font-semibold">{title}</h2>
      <ul aria-label={title} className="flex flex-col gap-1">
        {players.map((member) => (
          <li key={member.id}>{member.username}</li>
        ))}
      </ul>
    </section>
  );
}

const byTeam = (room: RoomSnapshot, team: Team | null) => room.players.filter((member) => member.team === team);

export function TeamBoard({ player, room, error, onChooseTeam }: TeamBoardProps) {
  return (
    <div className="flex w-full max-w-3xl flex-col gap-4">
      <h1 className="text-2xl font-bold">Sala</h1>
      <p>
        Você é <strong>{player.username}</strong>
      </p>
      {error && (
        <p role="alert" className="text-sm text-red-600">
          {error}
        </p>
      )}
      <div className="flex flex-col gap-4 md:flex-row">
        <Column title="Time Vermelho" players={byTeam(room, "vermelho")} className="border-red-500" />
        <Column title="Time Azul" players={byTeam(room, "azul")} className="border-blue-500" />
        <Column title="Sem time" players={byTeam(room, null)} className="border-neutral-400" />
      </div>
      <div className="flex gap-3">
        <button onClick={() => onChooseTeam("vermelho")} className="rounded bg-red-600 px-4 py-2 text-white">
          Entrar no Vermelho
        </button>
        <button onClick={() => onChooseTeam("azul")} className="rounded bg-blue-600 px-4 py-2 text-white">
          Entrar no Azul
        </button>
      </div>
    </div>
  );
}
