"use client";

import { useState } from "react";
import { MenuPanel } from "@/app/components/menu/menu-panel";

const CODE_LENGTH = 5;

// Entrar com o código que o amigo passou (5 letras). A senha só aparece quando a sala é
// privada (o servidor pede); sem senha, entra direto.
export function CodeCard({ disabled, needsPassword, onJoin }: { disabled: boolean; needsPassword: boolean; onJoin: (code: string, password?: string) => void }) {
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const ready = code.length === CODE_LENGTH && !disabled;
  return (
    <MenuPanel icon="chave" title="Entrar com código" order={1}>
      <input
        value={code}
        onChange={(event) => setCode(event.target.value.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, CODE_LENGTH))}
        onKeyDown={(event) => event.key === "Enter" && ready && onJoin(code, password || undefined)}
        placeholder="ABCDE"
        aria-label="Código da sala"
        className="w-full border-4 border-[#3b2a4f] bg-[#0b0710] px-3 py-3 text-center font-mono text-3xl font-black tracking-[0.5em] text-[#fde68a] outline-none placeholder:text-violet-300/25 focus:border-[#fbbf24]"
      />
      {needsPassword && <input value={password} onChange={(event) => setPassword(event.target.value)} maxLength={20} placeholder="Senha da sala" aria-label="Senha da sala" autoFocus className="border-4 border-[#fbbf24]/70 bg-[#0b0710] px-3 py-2 text-white outline-none placeholder:text-amber-200/40" />}
      <button type="button" disabled={!ready} onClick={() => onJoin(code, password || undefined)} className="menu-button mt-auto bg-[#d97706] px-4 py-3 text-lg font-black uppercase tracking-widest text-white">
        Entrar
      </button>
    </MenuPanel>
  );
}
