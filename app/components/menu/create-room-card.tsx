"use client";

import { useState } from "react";
import { ItemIcon } from "@/app/components/cave/item-icon";
import { DEFAULT_LOOT_CHOICE, LootRuleField, toLootRule } from "@/app/components/menu/loot-rule-field";
import { MenuPanel } from "@/app/components/menu/menu-panel";
import { CAPTURE_GOALS, DEFAULT_CAPTURE_GOAL, type CaptureGoal } from "@/app/game/lobby";
import type { LootRule } from "@/app/types/loot";

// Criar sala: o nome (opcional), pública ou privada (cadeado), a senha se for privada,
// quantas bandeiras um time captura para vencer (be42) e o que se perde ao morrer (be56).
export function CreateRoomCard({ name, disabled, onCreate }: { name: string; disabled: boolean; onCreate: (room: string, isPrivate: boolean, password: string | undefined, capturesToWin: CaptureGoal, lootRule: LootRule) => void }) {
  const [room, setRoom] = useState("");
  const [goal, setGoal] = useState<CaptureGoal>(DEFAULT_CAPTURE_GOAL);
  const [isPrivate, setPrivate] = useState(false);
  const [password, setPassword] = useState("");
  const [loot, setLoot] = useState(DEFAULT_LOOT_CHOICE);
  const lootRule = toLootRule(loot);
  const blocked = disabled || (isPrivate && password.trim() === "") || lootRule === null;
  return (
    <MenuPanel icon="coroa" title="Criar sala" order={0}>
      <input value={room} onChange={(event) => setRoom(event.target.value)} maxLength={24} placeholder={`Sala de ${name || "..."}`} aria-label="Nome da sala" className="border-4 border-[#3b2a4f] bg-[#0b0710] px-3 py-2 text-white outline-none placeholder:text-violet-300/40 focus:border-[#c084fc]" />
      <div role="radiogroup" aria-label="Quem pode entrar" className="grid grid-cols-2 gap-2">
        <PrivacyOption icon="cadeado-aberto" label="Pública" chosen={!isPrivate} onPick={() => setPrivate(false)} />
        <PrivacyOption icon="cadeado" label="Privada" chosen={isPrivate} onPick={() => setPrivate(true)} />
      </div>
      {isPrivate && <input value={password} onChange={(event) => setPassword(event.target.value)} maxLength={20} placeholder="Senha da sala" aria-label="Senha da sala" className="border-4 border-[#fbbf24]/70 bg-[#0b0710] px-3 py-2 text-white outline-none placeholder:text-amber-200/40" />}
      <div role="radiogroup" aria-label="Bandeiras para vencer" className="flex flex-col gap-1">
        <span className="text-xs font-bold uppercase tracking-widest text-violet-300">Bandeiras para vencer</span>
        <div className="grid grid-cols-3 gap-2">
          {CAPTURE_GOALS.map((option) => (
            <button key={option} type="button" role="radio" aria-checked={goal === option} onClick={() => setGoal(option)} className={`border-4 py-1 text-lg font-black ${goal === option ? "border-[#fbbf24] bg-[#3b2a1a] text-[#fde68a]" : "border-[#3b2a4f] bg-[#0b0710] text-violet-300 hover:border-[#6b4f8a]"}`}>
              {option}
            </button>
          ))}
        </div>
      </div>
      <LootRuleField choice={loot} onChange={setLoot} />
      <button type="button" disabled={blocked} onClick={() => lootRule && onCreate(room, isPrivate, isPrivate ? password : undefined, goal, lootRule)} className="menu-button mt-auto bg-[#7c3aed] px-4 py-3 text-lg font-black uppercase tracking-widest text-white">
        Criar
      </button>
    </MenuPanel>
  );
}

function PrivacyOption({ icon, label, chosen, onPick }: { icon: string; label: string; chosen: boolean; onPick: () => void }) {
  return (
    <button type="button" role="radio" aria-checked={chosen} onClick={onPick} className={`flex items-center justify-center gap-2 border-4 py-2 font-bold ${chosen ? "border-[#fbbf24] bg-[#3b2a1a] text-[#fde68a]" : "border-[#3b2a4f] bg-[#0b0710] text-violet-300 hover:border-[#6b4f8a]"}`}>
      <ItemIcon frame={icon} className="h-6 w-6" />
      {label}
    </button>
  );
}
