"use client";

import { fKeyAction } from "@/app/lib/f-key";
import { useCallback, useEffect, useState } from "react";
import { CaveHud } from "@/app/components/cave/cave-hud";
import { ChatBox } from "@/app/components/cave/chat-box";
import { useChatOpen } from "@/app/hooks/use-chat";
import { GameMenu } from "@/app/components/cave/game-menu";
import { useGameMenu, useGameMenuKey } from "@/app/hooks/use-game-menu";
import { DeathScreen } from "@/app/components/cave/death-screen";
import { CaveView } from "@/app/components/cave/cave-view";
import { GameError } from "@/app/components/cave/game-error";
import { CheatMenu } from "@/app/components/cave/cheat-menu";
import { WeaponBar } from "@/app/components/cave/weapon-bar";
import { InventoryScreen } from "@/app/components/cave/inventory-screen";
import { MatchResult } from "@/app/components/cave/match-result";
import { MenuFlow } from "@/app/components/menu/menu-flow";
import { TeamSwitch } from "@/app/components/menu/team-switch";
import { FlagArrow } from "@/app/components/cave/flag-arrow";
import { GameAlert } from "@/app/components/cave/game-alert";
import { MinerTimer } from "@/app/components/cave/miner-timer";
import { MinerGraceAlert } from "@/app/components/cave/miner-grace-alert";
import { Minimap } from "@/app/components/cave/minimap";
import { ViewportMask } from "@/app/components/cave/viewport-mask";
import { WorldMap } from "@/app/components/cave/world-map";
import { AllyMarkers } from "@/app/components/cave/ally-markers";
import { heldScopeOf } from "@/app/lib/scope-view";
import { VIEW_WIDTH } from "@/app/types/cave";
import { useMapToggle } from "@/app/hooks/use-map-toggle";
import { useInventory } from "@/app/hooks/use-inventory";
import { useBuildMode } from "@/app/hooks/use-build-mode";
import { useOpenSound } from "@/app/hooks/use-ui-sounds";
import { useShop } from "@/app/hooks/use-shop";
import type { ShopItemId } from "@/app/types/shop";
import { BaseStock } from "@/app/components/cave/base-stock";
import { StatusBars } from "@/app/components/cave/status-bars";
import { WeaponForge } from "@/app/components/cave/weapon-forge";
import { WeaponShop } from "@/app/components/cave/weapon-shop";
import { ForgeReveal } from "@/app/components/cave/forge-reveal";
import { Toast } from "@/app/components/toast";
import { useMoveKeys } from "@/app/hooks/use-move-keys";
import { useRoom } from "@/app/hooks/use-room";
import { useShadowSetting } from "@/app/hooks/use-shadow-setting";
import { isForgeEnabled } from "@/app/lib/forge-flag";
import { reserveOf } from "@/app/lib/resource-view";

// Forja por IA desligada por padrão (be14); ver app/lib/forge-flag.ts.
const FORGE_ENABLED = isForgeEnabled(process.env.NEXT_PUBLIC_WEAPON_FORGE);

export default function Home() {

  const {
    selfMotion, send, chat,
    connected,
    rooms,
    view,
    aimAngle,
    setAimAngle,
    scoping,
    scope,
    draw,
    error,
    forging,
    forgeError,
    revealed,
    dismissReveal,
    apiError,
    dismissApiError,
    notice,
    dismissNotice,
    dryFireId,
    move,
    attack,
    selectSlot,
    cycleSlot,
    reload,
    buyItem,
    detonate,
    healAlly,
    respawn,
    forgeWeapon,
  } = useRoom();
  const { shadow, toggleShadow } = useShadowSetting();
  const [teamsOpen, setTeamsOpen] = useState(false);
  // Menu do jogo (Esc ou o ícone do topo): aberto, as teclas do jogo e os outros atalhos param.
  const menu = useGameMenu();
  // Mesmos sons da loja ao abrir e ao fechar o menu (be53, AC-512).
  useOpenSound(menu.open);
  // O catálogo da loja abre de qualquer lugar (botão da barra ou B), mas só compra perto dela (use-shop.ts); o modo construção vive aqui porque comprar o armazém o liga.
  const shop = useShop(view);
  const shopOpen = shop.open;
  useOpenSound(shopOpen);
  const building = useBuildMode(!menu.open, view?.slots ?? []);
  const [cheatsOpen, setCheatsOpen] = useState(false);
  // Com a lista de times ou a loja aberta, as teclas do jogo ficam paradas.
  // Inventário (Tab): com ele aberto, as teclas do jogo também ficam paradas.
  const inventory = useInventory(view === null || view.death !== undefined || teamsOpen || shopOpen || menu.open);
  useOpenSound(inventory.open);
  // be54: terminou os 3 s do saque: o inventário abre sozinho com o painel da lápide.
  const openGraveId = view?.gravePanel?.graveId;
  const openInventory = inventory.setOpen;
  useEffect(() => {
    if (openGraveId !== undefined) openInventory(true);
  }, [openGraveId, openInventory]);
  // Mapa inteiro (M): aberto, as teclas do jogo também param.
  const worldMap = useMapToggle(view === null || teamsOpen || shopOpen || inventory.open || menu.open);
  // Esc fecha primeiro o que estiver aberto; só abre o menu quando nada está (be44).
  const closeTeamsAndCheats = useCallback(() => {
    setTeamsOpen(false);
    setCheatsOpen(false);
  }, []);
  useGameMenuKey(menu, view === null || teamsOpen || cheatsOpen || shopOpen || inventory.open || worldMap.open || building.active || building.wheelOpen, closeTeamsAndCheats);
  // Chat (Enter): não abre com outra janela na frente; aberto, as teclas do jogo param.
  const chatBox = useChatOpen(view === null || teamsOpen || cheatsOpen || shopOpen || inventory.open || worldMap.open || menu.open);
  // Cada botão do menu fecha o menu e faz o que diz.
  const fromMenu = (action: () => void) => () => {
    menu.setOpen(false);
    action();
  };
  // Tecla F (app/lib/f-key.ts): com o convite de cura, cura o aliado (be40); senão, perto da torreta
  // recarrega (servidor), perto da loja abre a loja, perto do armazém sem C4 plantado abre o armazém
  // (o inventário o mostra quando se está perto); senão detona os C4 (servidor).
  const interact = () => {
    const action = fKeyAction(view);
    if (action === "heal") healAlly();
    else if (action === "shop") shop.show();
    else if (action === "warehouse" || action === "grave") inventory.setOpen(true);
    else if (action === "server") detonate();
  };
  // Comprar o armazém só libera colocá-lo: a loja fecha e o modo construção liga com ele na mão.
  const buyShopItem = (item: ShopItemId) => {
    buyItem(item);
    if (item !== "armazem") return;
    shop.hide();
    building.placeWarehouse();
  };
  useMoveKeys(view !== null && !view.death && !teamsOpen && !shopOpen && !inventory.open && !worldMap.open && !menu.open && !chatBox.open, {
    onMove: move,
    onAttack: attack,
    onSelectSlot: selectSlot,
    onCycleSlot: cycleSlot,
    onReload: reload,
    onDetonate: interact,
    onDrop: () => send({ type: "drop" }),
  });

  // Fora de sala: tela inicial (criar, código, salas abertas). Na sala sem partida: lobby.
  const lobby = rooms.lobby;
  if (!lobby || lobby.phase === "lobby" || !view) {
    return <MenuFlow lobby={lobby} connected={connected} error={error} rooms={rooms.rooms} onRefresh={rooms.listRooms} onCreate={rooms.createRoom} onJoin={rooms.joinRoom} onTeam={rooms.setTeam} onStart={rooms.startMatch} onLeave={rooms.leaveRoom} />;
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
      <CaveHud view={view} menuOpen={menu.open} onOpenMenu={() => menu.setOpen(true)} />
      <div data-game-area className="relative min-h-0 flex-1">
        {/* Erro do jogo logo abaixo do placar: não empurra nada. */}
        {error && !teamsOpen && <GameError key={error} message={error} />}
        {/* Partida nova (mapa novo) ou troca de time: a caverna monta de novo, sem a memória antiga. */}
        <CaveView key={`${view.round ?? 0}-${view.team}`} view={view} username={view.self.username} aimAngle={aimAngle} onAim={setAimAngle} onAttack={attack} shadow={shadow} selfMotion={selfMotion} onSend={send} modes={{ aiming: { scoping, onScope: scope, onDraw: draw }, building }} />
        <ViewportMask />
        <BaseStock view={view} />
        <Minimap view={view} />
        <AllyMarkers view={view} zoom={scoping && heldScopeOf(view) ? (VIEW_WIDTH + 2 * heldScopeOf(view)!.cells) / VIEW_WIDTH : 1} />
        {/* Avisos fixos do alto, um embaixo do outro (nunca um por cima do outro), abaixo do placar pendurado (be44). */}
        <div className="pointer-events-none absolute inset-x-0 top-2 z-20 flex flex-col items-center gap-2 md:top-16">
          <MinerTimer view={view} hidden={notice?.code === "MINER_ON_ENEMY" || notice?.code === "MINER_ON_OWN"} />
          {view.minerGrace && <MinerGraceAlert view={view} />}
          <FlagArrow view={view} hidden={notice !== null} />
        </div>
        <ChatBox messages={chat} open={chatBox.open} team={view.team} onSend={(channel, text) => send({ type: "chat", channel, text })} onClose={chatBox.close} />
        {view.match && <MatchResult match={view.match} team={view.team} />}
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
        {/* Vida e munição na largura da fileira de itens logo abaixo (be44). */}
        <div className="flex w-fit max-w-full flex-col gap-2">
          <StatusBars health={view.self.health} maxHealth={view.self.maxHealth} slot={view.slotDetails[view.selectedSlot]} weaponWait={view.weaponWait} reserve={reserveOf(view)} dryFireId={dryFireId} />
          <WeaponBar view={view} onOpenBackpack={() => inventory.setOpen(true)} />
        </div>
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
        <GameAlert key={notice.id} code={notice.code} team={view.team} onClose={dismissNotice} />
      )}
      {apiError && (
        <Toast key={apiError.id} title="Erro da API da IA" message={apiError.text} onClose={dismissApiError} />
      )}

      {worldMap.open && <WorldMap view={view} onClose={() => worldMap.setOpen(false)} />}
      {inventory.open && (
        <InventoryScreen view={view} onMove={(from, to) => send({ type: "moveItem", from, to })} onQuick={(from) => send({ type: "quickMove", from })} onSell={(from) => send({ type: "sellItem", from })} onDiscard={(from) => send({ type: "discardItem", from })} onLoot={(graveId, from, to) => send({ type: "lootItem", graveId, from, to })} onTransfer={(resource, amount, direction) => send({ type: "transfer", resource, amount, direction })} onSelect={selectSlot} onClose={() => inventory.setOpen(false)} />
      )}

      {shopOpen && (
        <WeaponShop points={view.points} industrial={view.industrial ?? 0} slotsFull={[...view.slots, ...(view.backpack ?? [])].every((slot) => slot !== null)} nextSlot={view.slots.findIndex((slot) => slot === null)} warehouseBuilt={view.warehouse !== undefined} canBuy={shop.canBuy} onBuy={buyShopItem} onClose={shop.hide} />
      )}

      {menu.open && (
        <GameMenu
          showCheats={process.env.NODE_ENV !== "production"}
          cheatsOn={view.cheats?.length ?? 0}
          onCheats={fromMenu(() => setCheatsOpen(true))}
          onSwitchTeam={fromMenu(() => setTeamsOpen(true))}
          onLeave={fromMenu(rooms.leaveRoom)}
          onClose={() => menu.setOpen(false)}
          roster={view.roster}
          self={view.self.username}
        />
      )}

      {teamsOpen && (
        <div className="fixed inset-0 z-30 flex flex-col items-center justify-center gap-4 overflow-auto bg-cave-void/95 p-6">
          <TeamSwitch lobby={lobby} onTeam={(team) => (rooms.setTeam(team), setTeamsOpen(false))} onClose={() => setTeamsOpen(false)} onLeave={rooms.leaveRoom} />
        </div>
      )}
    </main>
  );
}
