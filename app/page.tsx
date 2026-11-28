"use client";

import { useState } from "react";
import { CaveHud } from "@/app/components/cave/cave-hud";
import { CaveView } from "@/app/components/cave/cave-view";
import { WeaponBar } from "@/app/components/cave/weapon-bar";
import { AmmoStatus } from "@/app/components/cave/ammo-status";
import { WeaponForge } from "@/app/components/cave/weapon-forge";
import { Toast } from "@/app/components/toast";
import { JoinForm } from "@/app/components/room/join-form";
import { TeamBoard } from "@/app/components/room/team-board";
import { useMoveKeys } from "@/app/hooks/use-move-keys";
import { useRoom } from "@/app/hooks/use-room";
import type { Team } from "@/app/types/room";

export default function Home() {
  const {
    connected,
    player,
    room,
    view,
    error,
    forging,
    forgeError,
    apiError,
    dismissApiError,
    join,
    chooseTeam,
    move,
    attack,
    selectSlot,
    cycleSlot,
    reload,
    forgeWeapon,
  } = useRoom();
  const [teamsOpen, setTeamsOpen] = useState(false);

  // Com a lista de times aberta, as teclas do jogo ficam paradas.
  useMoveKeys(view !== null && !teamsOpen, {
    onMove: move,
    onAttack: attack,
    onSelectSlot: selectSlot,
    onCycleSlot: cycleSlot,
    onReload: reload,
  });

  function handleChooseTeam(team: Team) {
    chooseTeam(team);
    setTeamsOpen(false);
  }

  if (!player) {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center gap-6 p-6">
        <h1 className="text-3xl font-bold">Your Magic</h1>
        <JoinForm connected={connected} error={error} onJoin={join} />
      </main>
    );
  }

  // Sem time ainda: só a lista de times.
  if (!view) {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center gap-6 p-6">
        <TeamBoard player={player} room={room} error={error} onChooseTeam={handleChooseTeam} />
      </main>
    );
  }

  // Com time: a caverna ocupa a tela e a lista de times só abre pelo botão.
  return (
    <main className="flex h-screen flex-col items-center justify-center gap-3 p-3">
      <CaveHud view={view} onSwitchTeam={() => setTeamsOpen(true)} />
      {error && !teamsOpen && (
        <p role="alert" className="text-sm text-red-600">
          {error}
        </p>
      )}
      {/* A caverna cresce até caber na altura da tela (proporção 21 × 15 das células). */}
      <div className="w-full [&>[role=grid]]:max-w-none" style={{ maxWidth: "calc((100vh - 11rem) * 21 / 15)" }}>
        <CaveView view={view} username={player.username} />
      </div>
      <WeaponBar view={view} />
      <AmmoStatus slot={view.slotDetails[view.selectedSlot]} />
      <WeaponForge
        forging={forging}
        error={forgeError}
        onForge={forgeWeapon}
        pending={view.slotDetails.find((slot) => slot?.status === "construindo") ?? null}
      />
      {apiError && (
        <Toast key={apiError.id} title="Erro da API da IA" message={apiError.text} onClose={dismissApiError} />
      )}

      {teamsOpen && (
        <div className="fixed inset-0 flex flex-col items-center justify-center gap-4 overflow-auto bg-white/95 p-6 dark:bg-black/95">
          <TeamBoard player={player} room={room} error={error} onChooseTeam={handleChooseTeam} />
          <button onClick={() => setTeamsOpen(false)} className="rounded border border-neutral-500 px-4 py-2">
            Voltar para a caverna
          </button>
        </div>
      )}
    </main>
  );
}
