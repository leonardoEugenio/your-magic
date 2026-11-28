"use client";

import { useState, type FormEvent } from "react";

type JoinFormProps = {
  connected: boolean;
  error: string | null;
  onJoin: (username: string) => void;
};

export function JoinForm({ connected, error, onJoin }: JoinFormProps) {
  const [username, setUsername] = useState("");

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    onJoin(username.trim());
  }

  return (
    <form onSubmit={handleSubmit} className="flex w-full max-w-sm flex-col gap-3">
      <label htmlFor="username" className="text-sm font-medium">
        Username
      </label>
      <input
        id="username"
        value={username}
        onChange={(event) => setUsername(event.target.value)}
        className="rounded border border-neutral-400 px-3 py-2"
        autoComplete="off"
      />
      {error && (
        <p role="alert" className="text-sm text-red-600">
          {error}
        </p>
      )}
      <button
        type="submit"
        disabled={!connected}
        className="rounded bg-neutral-900 px-4 py-2 text-white disabled:opacity-50"
      >
        Entrar
      </button>
    </form>
  );
}
