"use client";

import { useEffect, useState, type ReactNode } from "react";
import { ItemIcon } from "@/app/components/cave/item-icon";
import type { ChatMessage } from "@/app/hooks/use-chat";
import { SHEETS } from "@/app/lib/sprites";
import { CHAT_MAX_LENGTH, type ChatChannel, type ChatEntry } from "@/app/types/chat";

// be60: chat da partida no canto inferior direito, em pixel art (folha hud/chat). Fechado, mostra só as
// mensagens e some depois de CHAT_IDLE_MS sem novidade; aberto, ganha o campo de escrever.
export const CHAT_IDLE_MS = 60_000;

const CHANNEL_LABEL: Record<ChatChannel, string> = { todos: "Todos", equipe: "Equipe" };
export const TEAM_COLOR: Record<ChatEntry["team"], string> = { vermelho: "text-[#fca5a5]", azul: "text-[#93c5fd]" };

// A moldura (16 × 16 na arte) fatiada em 9: os cantos ficam do tamanho da arte e o meio estica.
const PX = 2;
const EDGE = 4;
const SLICES = [
  { from: 0, size: EDGE },
  { from: EDGE, size: 16 - 2 * EDGE },
  { from: 16 - EDGE, size: EDGE },
];

function Frame({ name, className = "", children }: { name: "painel" | "campo"; className?: string; children: ReactNode }) {
  const tracks = `${EDGE * PX}px 1fr ${EDGE * PX}px`;
  return (
    <div data-chat-frame={name} className={`relative ${className}`}>
      <span aria-hidden="true" className="absolute inset-0 grid" style={{ gridTemplateColumns: tracks, gridTemplateRows: tracks }}>
        {SLICES.flatMap((row) => SLICES.map((column) => <ItemIcon key={`${column.from}-${row.from}`} sheet={SHEETS.hudChat} frame={name} crop={{ x: column.from, y: row.from, w: column.size, h: row.size }} className="h-full w-full" />))}
      </span>
      <div className="relative px-2.5 py-1.5">{children}</div>
    </div>
  );
}

// Sem mensagem nova há CHAT_IDLE_MS (ou sem mensagem nenhuma)?
function useQuiet(lastId: number | undefined) {
  const [expired, setExpired] = useState<number>();
  useEffect(() => {
    if (lastId === undefined) return;
    const timer = setTimeout(() => setExpired(lastId), CHAT_IDLE_MS);
    return () => clearTimeout(timer);
  }, [lastId]);
  return lastId === undefined || expired === lastId;
}

function MessageList({ messages }: { messages: ChatMessage[] }) {
  return (
    <ul aria-label="Mensagens" aria-live="polite" className="flex flex-col gap-0.5">
      {messages.map((message) => (
        <li key={message.id} data-channel={message.channel} className="break-words">
          {message.channel === "equipe" && <span className="font-bold text-cave-gold">[Equipe] </span>}
          <span className={`font-bold ${TEAM_COLOR[message.team]}`}>{message.from}:</span> {message.text}
        </li>
      ))}
    </ul>
  );
}

type InputProps = {
  channel: ChatChannel;
  team: ChatEntry["team"];
  onToggle: () => void;
  onSubmit: (text: string) => void;
  onClose: () => void;
};

// O campo só existe com o chat aberto: fechar joga fora o que não foi enviado.
function ChatInput({ channel, team, onToggle, onSubmit, onClose }: InputProps) {
  const [draft, setDraft] = useState("");

  function handleKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Tab") {
      event.preventDefault();
      if (!event.repeat) onToggle();
      return;
    }
    if (event.key === "Escape") return onClose();
    if (event.key !== "Enter" || event.repeat || event.nativeEvent.isComposing) return;
    event.preventDefault();
    if (draft.trim()) onSubmit(draft.trim());
    onClose();
  }

  return (
    <Frame name="campo">
      <label className="flex items-center gap-1.5">
        <ItemIcon sheet={SHEETS.hudChat} frame={channel === "todos" ? "todos" : `equipe-${team}`} className="h-6 w-6 shrink-0" />
        <span data-chat-channel className="shrink-0 font-black uppercase text-cave-gold">
          {CHANNEL_LABEL[channel]}
        </span>
        <input
          autoFocus
          aria-label="Mensagem do chat"
          value={draft}
          maxLength={CHAT_MAX_LENGTH}
          placeholder="Tab troca o modo"
          autoComplete="off"
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={handleKeyDown}
          // Clicou fora: fecha. Trocar de janela não conta (o campo continua sendo o ativo).
          onBlur={(event) => document.activeElement !== event.currentTarget && onClose()}
          className="min-w-0 flex-1 select-text bg-transparent text-white outline-none placeholder:text-violet-400/70"
        />
      </label>
    </Frame>
  );
}

type Props = {
  messages: ChatMessage[];
  open: boolean;
  team: ChatEntry["team"];
  onSend: (channel: ChatChannel, text: string) => void;
  onClose: () => void;
};

export function ChatBox({ messages, open, team, onSend, onClose }: Props) {
  const [channel, setChannel] = useState<ChatChannel>("todos");
  const quiet = useQuiet(messages.at(-1)?.id);
  if (!open && quiet) return null;

  return (
    // Fechado, o mouse passa direto: dá para mirar e atacar por cima das mensagens.
    <section aria-label="Chat" className={`absolute bottom-2 right-2 z-20 flex w-[min(20rem,calc(100%-1rem))] flex-col gap-1 text-xs sm:text-sm ${open ? "" : "pointer-events-none"}`}>
      {messages.length > 0 && (
        <Frame name="painel">
          <MessageList messages={messages} />
        </Frame>
      )}
      {open && <ChatInput channel={channel} team={team} onToggle={() => setChannel(channel === "todos" ? "equipe" : "todos")} onSubmit={(text) => onSend(channel, text)} onClose={onClose} />}
    </section>
  );
}
