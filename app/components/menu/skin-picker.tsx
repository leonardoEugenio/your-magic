"use client";

import { useEffect, useState } from "react";
import { SkinFace, SkinPreview } from "@/app/components/menu/skin-sprite";
import { useSavedSkin } from "@/app/hooks/use-saved-skin";
import { SKIN_IDS, SKIN_NAMES, type SkinId } from "@/app/game/skins";
import type { Team } from "@/app/types/room";

// Janela de escolha da skin: um cartão para cada uma, com o boneco respirando. Clicar equipa e fecha.
// A skin é só aparência (não muda dano, vida nem velocidade) e vale na sala e na partida.
type Props = { team: Team; current: SkinId; onPick: (skin: SkinId) => void; onClose: () => void };

export function SkinPicker({ team, current, onPick, onClose }: Props) {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
  return (
    <div role="dialog" aria-modal="true" aria-label="Escolher skin" className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-3" onClick={onClose}>
      <section onClick={(event) => event.stopPropagation()} className="menu-board menu-card flex max-h-[92dvh] w-full max-w-3xl flex-col gap-3 overflow-y-auto">
        <PickerHeader onClose={onClose} />
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {SKIN_IDS.map((id) => (
            <SkinCard key={id} id={id} team={team} picked={id === current} onPick={onPick} />
          ))}
        </ul>
      </section>
    </div>
  );
}

function PickerHeader({ onClose }: { onClose: () => void }) {
  return (
        <header className="flex items-center justify-between gap-3">
          <div>
            <h2 className="text-2xl font-black uppercase tracking-widest text-white">Skins</h2>
            <p className="text-xs font-bold text-violet-300 sm:text-sm">Só muda o visual: não muda vida, dano nem velocidade.</p>
          </div>
          <button type="button" onClick={onClose} className="menu-button bg-[#3b2a4f] px-4 py-2 font-black uppercase tracking-widest text-violet-100">Fechar</button>
        </header>
  );
}

function SkinCard({ id, team, picked, onPick }: { id: SkinId; team: Team; picked: boolean; onPick: (skin: SkinId) => void }) {
  return (
    <li>
      <button
        type="button"
        aria-pressed={picked}
        data-skin={id}
        onClick={() => onPick(id)}
        className={`lobby-card flex h-full w-full flex-col items-center gap-2 border-4 bg-[#0e0914] px-2 pb-2 pt-3 transition-[filter,transform] hover:-translate-y-0.5 hover:brightness-125 ${picked ? "border-[#fde68a]" : "border-white/15"}`}
      >
        <span className="flex h-28 items-end justify-center">
          <SkinPreview skin={id} team={team} unit="4px" />
        </span>
        <span className="text-center text-sm font-black uppercase tracking-wider text-white">{SKIN_NAMES[id]}</span>
        <span className={`px-2 text-[10px] font-black uppercase ${picked ? "bg-[#fde68a] text-[#1c1326]" : "text-violet-300"}`}>{picked ? "Equipada" : "Equipar"}</span>
      </button>
    </li>
  );
}

// O botão "Skins" da sala: mostra o rosto da skin equipada e abre a janela de escolha. A escolha fica salva no navegador
// e vale em toda sala em que a pessoa entrar (use-lobby.ts).
export function SkinsButton({ team, current, onSkin }: { team: Team; current: SkinId; onSkin: (skin: SkinId) => void }) {
  const [open, setOpen] = useState(false);
  const [, save] = useSavedSkin();
  const pick = (skin: SkinId) => {
    save(skin);
    onSkin(skin);
    setOpen(false);
  };
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} title="Escolher a skin do seu boneco" className="menu-button flex items-center gap-2 border-2 border-[#fbbf24]/80 bg-[#2a1c10] px-4 py-2 font-black uppercase tracking-widest text-[#fde68a]">
        <SkinFace skin={current} team={team} className="h-8 w-10 shrink-0" />
        Skins
      </button>
      {open && <SkinPicker team={team} current={current} onPick={pick} onClose={() => setOpen(false)} />}
    </>
  );
}
