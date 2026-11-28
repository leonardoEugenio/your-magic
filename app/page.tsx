"use client";

import { JoinForm } from "@/app/components/room/join-form";
import { TeamBoard } from "@/app/components/room/team-board";
import { useRoom } from "@/app/hooks/use-room";

export default function Home() {
  const { connected, player, room, error, join, chooseTeam } = useRoom();

  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-6 p-6">
      {player ? (
        <TeamBoard player={player} room={room} error={error} onChooseTeam={chooseTeam} />
      ) : (
        <>
          <h1 className="text-3xl font-bold">Your Magic</h1>
          <JoinForm connected={connected} error={error} onJoin={join} />
        </>
      )}
    </main>
  );
}
