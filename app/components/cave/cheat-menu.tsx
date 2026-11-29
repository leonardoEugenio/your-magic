"use client";

import { CHEAT_IDS, CHEAT_INFO, type CheatId } from "@/app/types/cheats";

type Props = { enabled: readonly CheatId[]; onToggle: (id: CheatId, on: boolean) => void; onClose: () => void };

// Menu de cheats de teste (só em desenvolvimento): cada item liga ou desliga
// um cheat para este jogador. Não trava o jogo: dá para andar com ele aberto.
export function CheatMenu({ enabled, onToggle, onClose }: Props) {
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
        {CHEAT_IDS.map((id) => {
          const on = enabled.includes(id);
          return (
            <li key={id}>
              <label className="flex cursor-pointer items-start gap-2 rounded p-1 hover:bg-white/5" title={CHEAT_INFO[id].hint}>
                <input
                  type="checkbox"
                  checked={on}
                  onChange={(event) => {
                    // Sem foco no campo, o Espaço do jogo não o aciona de novo.
                    event.currentTarget.blur();
                    onToggle(id, event.currentTarget.checked);
                  }}
                  className="mt-0.5 h-4 w-4 accent-emerald-400"
                />
                <span>
                  <span className={on ? "font-semibold text-emerald-300" : ""}>{CHEAT_INFO[id].label}</span>
                  <span className="block text-xs text-violet-300">{CHEAT_INFO[id].hint}</span>
                </span>
              </label>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
