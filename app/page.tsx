"use client";

import { useEffect, useRef, useState } from "react";
import { CaveHud } from "@/app/components/cave/cave-hud";
import { DeathScreen } from "@/app/components/cave/death-screen";
import { CaveView } from "@/app/components/cave/cave-view";
import { CheatMenu } from "@/app/components/cave/cheat-menu";
import { WeaponBar } from "@/app/components/cave/weapon-bar";
import { StatusBars } from "@/app/components/cave/status-bars";
import { WeaponForge } from "@/app/components/cave/weapon-forge";
import { WeaponShop } from "@/app/components/cave/weapon-shop";
import { ForgeReveal } from "@/app/components/cave/forge-reveal";
import { Toast } from "@/app/components/toast";
import { JoinForm } from "@/app/components/room/join-form";
import { TeamBoard } from "@/app/components/room/team-board";
import { useMoveKeys } from "@/app/hooks/use-move-keys";
import { useRoom } from "@/app/hooks/use-room";
import { useShadowSetting } from "@/app/hooks/use-shadow-setting";
import { NOTICE_INFO } from "@/app/lib/notice-info";
import { isForgeEnabled } from "@/app/lib/forge-flag";
import type { Team } from "@/app/types/room";

// Forja por IA desligada por padrão (be14); ver app/lib/forge-flag.ts.
const FORGE_ENABLED = isForgeEnabled(process.env.NEXT_PUBLIC_WEAPON_FORGE);

export default function Home() {
  // Baixa o PixiJS já na tela de entrada (be15): ao entrar na caverna ele está
  // pronto, sem engasgo no primeiro passo.
  useEffect(() => {
    void import("pixi.js");
  }, []);

  const {
    selfMotion, send,
    connected,
    player,
    room,
    view,
    aimAngle,
    setAimAngle,
    scoping,
    scope,
    error,
    forging,
    forgeError,
    revealed,
    dismissReveal,
    apiError,
    dismissApiError,
    notice,
    dismissNotice,
    join,
    chooseTeam,
    move,
    attack,
    selectSlot,
    cycleSlot,
    reload,
    buyItem,
    detonate,
    respawn,
    forgeWeapon,
  } = useRoom();
  const { shadow, toggleShadow } = useShadowSetting();
  const [teamsOpen, setTeamsOpen] = useState(false);
  const [shopOpen, setShopOpen] = useState(false);
  const [cheatsOpen, setCheatsOpen] = useState(false);
  const [joiningTeam, setJoiningTeam] = useState<Team | null>(null);
  const joiningTeamSent = useRef(false);

  useEffect(() => {
    if (!joiningTeam || error) {
      joiningTeamSent.current = false;
      return;
    }
    if (player && !joiningTeamSent.current) {
      joiningTeamSent.current = true;
      chooseTeam(joiningTeam);
    }
  }, [chooseTeam, error, joiningTeam, player]);

  // Com a lista de times ou a loja aberta, as teclas do jogo ficam paradas.
  useMoveKeys(view !== null && !view.death && !teamsOpen && !shopOpen, {
    onMove: move,
    onAttack: attack,
    onSelectSlot: selectSlot,
    onCycleSlot: cycleSlot,
    onReload: reload,
    onOpenShop: () => setShopOpen(true),
    onDetonate: detonate,
  });

  function handleChooseTeam(team: Team) {
    setJoiningTeam(null);
    joiningTeamSent.current = false;
    chooseTeam(team);
    setTeamsOpen(false);
  }

  function handleJoinTeam(username: string, team: Team) {
    setJoiningTeam(team);
    join(username);
  }

  if (!player || (joiningTeam && !view && !error)) {
    return (
      <main className="room-menu flex min-h-dvh flex-col items-center justify-center gap-6 overflow-y-auto p-6">
        <JoinForm connected={connected} error={error} room={room} joining={joiningTeam !== null && !error} onJoin={handleJoinTeam} />
      </main>
    );
  }

  // Sem time ainda: só a lista de times.
  if (!view) {
    return (
      <main className="room-menu flex min-h-dvh flex-col items-center justify-center gap-6 overflow-y-auto p-4 sm:p-6">
        <TeamBoard player={player} room={room} error={error} onChooseTeam={handleChooseTeam} />
      </main>
    );
  }

  // Com time: tela cheia em três faixas — HUD superior, caverna e HUD inferior.
  // Os HUDs ficam fora da caverna: a câmera e a sombra da visão não os alcançam.
  // Arma revelada (be10): a tela inteira treme e o cartão aparece no centro da caverna.
  return (
    <main
      data-screen="cave"
      data-shaking={revealed ? "true" : undefined}
      className={`fixed inset-0 flex h-dvh w-screen select-none flex-col overflow-hidden bg-cave-void text-violet-100 ${revealed ? "screen-shake" : ""}`}
    >
      <CaveHud view={view} onSwitchTeam={() => setTeamsOpen(true)} onOpenShop={() => setShopOpen(true)} onOpenCheats={() => setCheatsOpen((open) => !open)} />
      <div data-game-area className="relative min-h-0 flex-1 [container-type:size]">
        {/* Erro do jogo por cima da escuridão do topo: não empurra nada. */}
        {error && !teamsOpen && (
          <p role="alert" className="absolute inset-x-0 top-2 z-20 mx-auto w-fit rounded border-2 border-red-500/70 bg-cave-panel px-3 py-1 text-sm text-red-300">
            {error}
          </p>
        )}
        <CaveView view={view} username={player.username} aimAngle={aimAngle} onAim={setAimAngle} onAttack={attack} shadow={shadow} selfMotion={selfMotion} onSend={send} scoping={scoping} onScope={scope} />
        {view.death && <DeathScreen key={view.death.remainingMs} death={view.death} onRespawn={respawn} />}
        {revealed && <ForgeReveal key={revealed.id} slot={revealed.slot} onClose={dismissReveal} />}
        {cheatsOpen && <CheatMenu enabled={view.cheats ?? []} shadow={shadow} onToggleShadow={toggleShadow} onToggle={(id, on) => send({ type: "cheat", id, on })} onClose={() => setCheatsOpen(false)} />}
      </div>
      <footer
        data-hud="bottom"
        className="relative z-20 flex shrink-0 flex-col items-center gap-2 bg-gradient-to-t from-cave-void/85 to-cave-void/30 px-3 pt-2"
        style={{
          paddingBottom: "max(0.5rem, env(safe-area-inset-bottom))",
          paddingLeft: "max(0.75rem, env(safe-area-inset-left))",
          paddingRight: "max(0.75rem, env(safe-area-inset-right))",
        }}
      >
        <StatusBars health={view.self.health} slot={view.slotDetails[view.selectedSlot]} weaponWait={view.weaponWait} />
        <WeaponBar view={view} />
        {FORGE_ENABLED && (
          <WeaponForge
            forging={forging}
            error={forgeError}
            onForge={forgeWeapon}
            pending={view.slotDetails.find((slot) => slot?.status === "construindo") ?? null}
          />
        )}
      </footer>
      {notice && (
        <Toast key={notice.id} title={NOTICE_INFO[notice.code].title} message={NOTICE_INFO[notice.code].message} onClose={dismissNotice} />
      )}
      {apiError && (
        <Toast key={apiError.id} title="Erro da API da IA" message={apiError.text} onClose={dismissApiError} />
      )}

      {shopOpen && (
        <WeaponShop points={view.points} industrial={view.industrial ?? 0} slotsFull={view.slots.every((slot) => slot !== null)} nextSlot={view.slots.findIndex((slot) => slot === null)} onBuy={buyItem} onClose={() => setShopOpen(false)} />
      )}

      {teamsOpen && (
        <div className="fixed inset-0 z-30 flex flex-col items-center justify-center gap-4 overflow-auto bg-cave-void/95 p-6">
          <TeamBoard player={player} room={room} error={error} onChooseTeam={handleChooseTeam} />
          <button onClick={() => setTeamsOpen(false)} className="rounded border-2 border-cave-stone bg-cave-panel px-4 py-2 hover:brightness-125 active:translate-y-px">
            Voltar para a caverna
          </button>
        </div>
      )}
    </main>
  );
}
