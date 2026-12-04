"use client";

import { ItemIcon } from "@/app/components/cave/item-icon";
import { MenuPanel } from "@/app/components/menu/menu-panel";
import type { RoomSummary } from "@/app/game/lobby";

// Salas abertas (públicas), atualizadas sozinhas: nome, anfitrião (coroa), quantos em
// cada time (bolinhas vermelhas e azuis) e se já estão jogando. Clicar entra.
export function RoomList({ rooms, disabled, onJoin }: { rooms: RoomSummary[]; disabled: boolean; onJoin: (code: string) => void }) {
  return (
    <MenuPanel icon="cadeado-aberto" title="Salas abertas" className="md:col-span-2 lg:col-span-1" order={2}>
      {rooms.length === 0 ? (
        <p className="flex flex-1 flex-col items-center justify-center gap-2 py-6 text-center text-sm text-violet-300/80">
          <ItemIcon frame="coroa" className="h-10 w-10 opacity-40" />
          Nenhuma sala aberta. Crie a sua!
        </p>
      ) : (
        <ol className="flex max-h-72 flex-col gap-2 overflow-y-auto pr-1">
          {rooms.map((room) => <RoomRow key={room.code} room={room} disabled={disabled} onJoin={onJoin} />)}
        </ol>
      )}
    </MenuPanel>
  );
}

function RoomRow({ room, disabled, onJoin }: { room: RoomSummary; disabled: boolean; onJoin: (code: string) => void }) {
  const full = room.players >= room.max;
  return (
    <li className="lobby-card">
      <button type="button" disabled={disabled || full} onClick={() => onJoin(room.code)} className="menu-button flex w-full items-center gap-3 bg-[#2a1f36] p-2 text-left hover:bg-[#3b2a4f]">
        <RoomTitle room={room} />
        <TeamDots room={room} />
        <span className={`shrink-0 px-2 py-0.5 text-[10px] font-black uppercase ${room.playing ? "bg-emerald-700 text-emerald-100" : "bg-[#3b2a4f] text-violet-200"}`}>{statusOf(room, full)}</span>
      </button>
    </li>
  );
}

function statusOf(room: RoomSummary, full: boolean): string {
  if (full) return "Cheia";
  return room.playing ? "Jogando" : "No lobby";
}

function RoomTitle({ room }: { room: RoomSummary }) {
  return (
    <span className="flex min-w-0 flex-1 flex-col">
      <strong className="truncate text-white">{room.name}</strong>
      <span className="flex items-center gap-1 text-xs text-violet-300">
        <ItemIcon frame="coroa" className="h-4 w-4" />
        {room.host}
      </span>
    </span>
  );
}

const DOT_COLOR = { vermelho: "bg-red-500", azul: "bg-blue-500" } as const;

// Uma bolinha por vaga de cada time: cheia se tem alguém.
function TeamDots({ room }: { room: RoomSummary }) {
  const half = room.max / 2;
  return (
    <span aria-label={`${room.players} de ${room.max} jogadores`} className="flex shrink-0 flex-col gap-0.5">
      {(["vermelho", "azul"] as const).map((team) => (
        <span key={team} className="flex gap-0.5">
          {Array.from({ length: half }, (_, i) => (
            <span key={i} className={`h-2 w-2 ${i < room.teams[team] ? DOT_COLOR[team] : "bg-black/50"}`} />
          ))}
        </span>
      ))}
    </span>
  );
}
