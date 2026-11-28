"use client";

import { useState } from "react";
import type { RoomSnapshot, Team } from "@/app/types/room";
import { TeamBoard } from "@/app/components/room/team-board";

type JoinFormProps = {
  connected: boolean;
  error: string | null;
  room: RoomSnapshot;
  joining: boolean;
  onJoin: (username: string, team: Team) => void;
};

function PersonIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="h-6 w-6 fill-current text-violet-300">
      <path d="M12 12a5 5 0 1 0 0-10 5 5 0 0 0 0 10Zm0 2c-5 0-9 2.5-9 5.5V22h18v-2.5c0-3-4-5.5-9-5.5Z" />
    </svg>
  );
}

export function JoinForm({ connected, error, room, joining, onJoin }: JoinFormProps) {
  const [username, setUsername] = useState("");
  const trimmedUsername = username.trim();
  const usernameIsValid = /^[A-Za-z0-9_]{3,16}$/.test(trimmedUsername);
  let hint = "Use de 3 a 16 letras, números ou _.";
  if (usernameIsValid) hint = "Agora escolha um time para entrar.";
  if (joining) hint = "Entrando no time…";

  function handleChooseTeam(team: Team) {
    if (usernameIsValid && connected && !joining) onJoin(trimmedUsername, team);
  }

  return (
    <div className="flex w-full max-w-3xl flex-col gap-5">
      <h1 className="text-center text-3xl font-extrabold tracking-tight text-white drop-shadow-[0_0_12px_rgba(192,132,252,0.8)] sm:text-4xl">
        Entrar na Sala
      </h1>
      <div className="flex flex-col gap-2 rounded-2xl border-2 border-violet-500/80 bg-cave-panel/90 p-3 shadow-[0_0_20px_rgba(168,85,247,0.18)] sm:flex-row sm:items-center sm:gap-4 sm:px-5">
        <label htmlFor="username" className="flex shrink-0 items-center gap-3 font-semibold text-violet-100">
          <PersonIcon />
          Seu nome
        </label>
        <input
          id="username"
          value={username}
          onChange={(event) => setUsername(event.target.value)}
          placeholder="Digite seu nome..."
          aria-invalid={trimmedUsername.length > 0 && !usernameIsValid}
          aria-describedby="username-hint"
          className="min-w-0 flex-1 rounded-xl border-2 border-violet-500 bg-cave-void px-4 py-3 text-lg text-white outline-none transition placeholder:text-violet-200/55 focus:border-fuchsia-300 focus:ring-2 focus:ring-fuchsia-400/40"
          autoComplete="nickname"
          autoFocus
        />
      </div>
      <p id="username-hint" className="-mt-3 text-center text-sm text-violet-200/80">
        {hint}
      </p>
      <TeamBoard
        player={null}
        room={room}
        error={error}
        canChooseTeam={connected && usernameIsValid && !joining}
        onChooseTeam={handleChooseTeam}
      />
    </div>
  );
}
