"use client";

import { CaveHud } from "@/app/components/cave/cave-hud";
import { CaveView } from "@/app/components/cave/cave-view";
import { JoinForm } from "@/app/components/room/join-form";
import { TeamBoard } from "@/app/components/room/team-board";
import { useMoveKeys } from "@/app/hooks/use-move-keys";
import { useRoom } from "@/app/hooks/use-room";

export default function Home() {
  const { connected, player, room, view, error, join, chooseTeam, move } = useRoom();
  useMoveKeys(view !== null, move);

  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-6 p-6">
      {player ? (
        <div className="flex w-full flex-col items-center gap-6 xl:flex-row xl:items-start xl:justify-center">
          {view && (
            <div className="flex w-full max-w-3xl flex-col gap-3">
              <CaveHud view={view} />
              <CaveView view={view} username={player.username} />
            </div>
          )}
          <TeamBoard player={player} room={room} error={error} onChooseTeam={chooseTeam} />
        </div>
      ) : (
        <>
          <h1 className="text-3xl font-bold">Your Magic</h1>
          <JoinForm connected={connected} error={error} onJoin={join} />
        </>
      )}
    </main>
  );
}
