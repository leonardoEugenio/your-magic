"use client";

import { InventoryHero } from "@/app/components/cave/inventory-hero";

export const NAME_PATTERN = /^[A-Za-z0-9_]{3,16}$/;

// O seu nome, ao lado do seu boneco respirando. Nome inválido: a borda fica vermelha e
// os botões das salas ficam apagados até arrumar.
export function NameCard({ name, onChange }: { name: string; onChange: (name: string) => void }) {
  const valid = NAME_PATTERN.test(name.trim());
  return (
    <div className="flex w-full max-w-md items-center gap-3 border-4 border-[#6b4f8a] bg-[#140d1c]/95 p-2 pr-4 shadow-[0_0_0_3px_#0e0914,0_0_20px_rgba(168,85,247,0.35)]">
      <div className="w-20 shrink-0">
        <InventoryHero team="vermelho" weapon={null} weaponType={null} />
      </div>
      <label className="flex min-w-0 flex-1 flex-col gap-1">
        <span className="text-xs font-bold uppercase tracking-widest text-violet-300">Seu nome</span>
        <input
          value={name}
          onChange={(event) => onChange(event.target.value)}
          placeholder="Digite seu nome"
          maxLength={16}
          autoComplete="nickname"
          aria-invalid={!valid}
          title="3 a 16 letras, números ou _"
          className={`w-full border-4 bg-[#0b0710] px-3 py-2 text-xl font-bold text-white outline-none placeholder:text-violet-300/40 ${valid ? "border-[#6b4f8a] focus:border-[#c084fc]" : "border-red-500/80"}`}
        />
      </label>
    </div>
  );
}
