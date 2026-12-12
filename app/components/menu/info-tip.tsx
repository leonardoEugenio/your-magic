"use client";

import { useId, useState } from "react";

// O "?" de ajuda: o balão com a explicação abre ao passar o mouse, focar ou tocar, e fecha ao
// sair, ao perder o foco ou com Esc. `label` diz do que é a ajuda (para o leitor de tela).
export function InfoTip({ label, text }: { label: string; text: string }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  return (
    <span className="relative inline-flex shrink-0" onMouseEnter={() => setOpen(true)} onMouseLeave={() => setOpen(false)}>
      <button
        type="button"
        aria-label={`Ajuda: ${label}`}
        aria-describedby={open ? id : undefined}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        // No toque do Safari o botão não ganha foco sozinho: sem o foco, o balão não fecharia.
        onClick={(event) => {
          event.currentTarget.focus();
          setOpen(true);
        }}
        onKeyDown={(event) => event.key === "Escape" && setOpen(false)}
        className="grid h-7 w-7 place-items-center border-2 border-[#6b4f8a] bg-[#0b0710] text-sm font-black text-violet-200 hover:border-[#c084fc]"
      >
        ?
      </button>
      {open && (
        <span id={id} role="tooltip" className="absolute bottom-full right-0 z-20 mb-1 w-56 border-2 border-[#6b4f8a] bg-[#1a1025] p-2 text-left text-xs font-normal normal-case tracking-normal text-white shadow">
          {text}
        </span>
      )}
    </span>
  );
}
