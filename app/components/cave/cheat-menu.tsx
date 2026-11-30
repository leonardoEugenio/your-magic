"use client";

import { CHEAT_IDS, CHEAT_INFO, type CheatId } from "@/app/types/cheats";

type Props = {
  enabled: readonly CheatId[];
  onToggle: (id: CheatId, on: boolean) => void;
  // Sombra da visão (be13): ligar ou desligar mora aqui, junto dos cheats.
  shadow: boolean;
  onToggleShadow: () => void;
  onClose: () => void;
};

type RowProps = { label: string; hint: string; on: boolean; onChange: (on: boolean) => void };

// Uma linha do menu: caixa de marcar, nome e explicação.
function CheatRow({ label, hint, on, onChange }: RowProps) {
  return (
    <li>
      <label className="flex cursor-pointer items-start gap-2 rounded p-1 hover:bg-white/5" title={hint}>
        <input
          type="checkbox"
          checked={on}
          onChange={(event) => {
            // Sem foco no campo, o Espaço do jogo não o aciona de novo.
            event.currentTarget.blur();
            onChange(event.currentTarget.checked);
          }}
          className="mt-0.5 h-4 w-4 accent-emerald-400"
        />
        <span>
          <span className={on ? "font-semibold text-emerald-300" : ""}>{label}</span>
          <span className="block text-xs text-violet-300">{hint}</span>
        </span>
      </label>
    </li>
  );
}

// Menu de cheats de teste (só em desenvolvimento): cada item liga ou desliga
// um cheat para este jogador. Não trava o jogo: dá para andar com ele aberto.
export function CheatMenu({ enabled, onToggle, shadow, onToggleShadow, onClose }: Props) {
  return (
    <section
      data-cheat-menu
      aria-label="Cheats de teste"
      className="pointer-events-auto absolute right-3 top-16 z-30 w-72 rounded-xl border-2 border-emerald-400/70 bg-cave-panel/95 p-3 text-sm text-violet-100 shadow-[0_0_18px_rgba(52,211,153,0.35)]"
    >
      <header className="mb-2 flex items-center justify-between">
        <h2 className="font-bold text-emerald-300">Cheats de teste</h2>
        <button type="button" aria-label="Fechar" onClick={onClose} className="rounded px-2 hover:bg-white/10">
          ✕
        </button>
      </header>
      <ul className="flex flex-col gap-1">
        <CheatRow label="Sombra da visão" hint="Escurece o que você não está vendo" on={shadow} onChange={() => onToggleShadow()} />
        {CHEAT_IDS.map((id) => (
          <CheatRow key={id} label={CHEAT_INFO[id].label} hint={CHEAT_INFO[id].hint} on={enabled.includes(id)} onChange={(on) => onToggle(id, on)} />
        ))}
      </ul>
    </section>
  );
}
