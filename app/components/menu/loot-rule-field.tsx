"use client";

import { InfoTip } from "@/app/components/menu/info-tip";
import { DEFAULT_LOOT_RULE, lootRuleSchema, type LootRule } from "@/app/types/loot";

// be56: a regra de saque na tela: a escolha ao criar a sala e a linha que o lobby mostra.

type Mode = LootRule["mode"];

// O que está no formulário. A porcentagem é o texto digitado, que pode estar vazio ou inválido.
export type LootChoice = { mode: Mode; percent: string; loseMaterials: boolean };

export const DEFAULT_LOOT_CHOICE: LootChoice = { mode: DEFAULT_LOOT_RULE.mode, percent: "50", loseMaterials: true };

// A regra escolhida, ou null enquanto a porcentagem do Saque parcial não vale.
export function toLootRule({ mode, percent, loseMaterials }: LootChoice): LootRule | null {
  const result = lootRuleSchema.safeParse({ mode, percent: Number(percent), loseMaterials });
  return result.success ? result.data : null;
}

const MODES: Record<Mode, { label: string; help: string }> = {
  completo: { label: "Saque completo", help: "Ao morrer, todos os seus itens (barra, mochila e armadura) ficam na lápide para quem chegar saquear." },
  parcial: { label: "Saque parcial", help: "Ao morrer, só uma porcentagem dos seus itens, sorteados, fica na lápide. O resto continua com você." },
  "sem-saque": { label: "Sem saque", help: "Ao morrer, você renasce com tudo: itens, armadura, materiais e material industrial. Não há o que saquear." },
};

const MATERIALS_HELP = "Vale para os materiais e o material industrial. No Saque completo você perde metade dos dois; no Saque parcial, a mesma porcentagem dos itens.";

// A regra em uma linha, para o lobby.
export function lootRuleSummary(rule: LootRule): string {
  const { label } = MODES[rule.mode];
  if (rule.mode === "sem-saque") return `${label}: renasce com tudo`;
  const items = rule.mode === "completo" ? "todos os itens" : `${rule.percent}% dos itens`;
  return `${label}: ${items} · ${rule.loseMaterials ? "perde materiais" : "materiais ficam"}`;
}

// A explicação da regra da sala, para o tooltip do lobby.
export function lootRuleHelp(rule: LootRule): string {
  const { help } = MODES[rule.mode];
  if (rule.mode === "sem-saque") return help;
  return `${help} ${rule.loseMaterials ? MATERIALS_HELP : "Os materiais e o material industrial ficam com você."}`;
}

export function LootRuleField({ choice, onChange }: { choice: LootChoice; onChange: (choice: LootChoice) => void }) {
  return (
    <div className="flex flex-col gap-2">
      <div role="radiogroup" aria-label="Perda ao morrer" className="flex flex-col gap-1">
        <span className="text-xs font-bold uppercase tracking-widest text-violet-300">Perda ao morrer</span>
        {(Object.keys(MODES) as Mode[]).map((mode) => (
          <div key={mode} className="flex items-center gap-2">
            <button type="button" role="radio" aria-checked={choice.mode === mode} onClick={() => onChange({ ...choice, mode })} className={`flex-1 border-4 py-1 font-bold ${choice.mode === mode ? "border-[#fbbf24] bg-[#3b2a1a] text-[#fde68a]" : "border-[#3b2a4f] bg-[#0b0710] text-violet-300 hover:border-[#6b4f8a]"}`}>
              {MODES[mode].label}
            </button>
            {mode === "parcial" && choice.mode === "parcial" && <PercentInput value={choice.percent} onChange={(percent) => onChange({ ...choice, percent })} />}
            <InfoTip label={MODES[mode].label} text={MODES[mode].help} />
          </div>
        ))}
      </div>
      {choice.mode !== "sem-saque" && (
        <div className="flex items-center justify-between gap-2">
          <label className="flex items-center gap-2 text-sm font-bold text-violet-200">
            <input type="checkbox" checked={choice.loseMaterials} onChange={(event) => onChange({ ...choice, loseMaterials: event.target.checked })} className="h-5 w-5 accent-[#fbbf24]" />
            Perder materiais
          </label>
          <InfoTip label="Perder materiais" text={MATERIALS_HELP} />
        </div>
      )}
    </div>
  );
}

// A porcentagem do Saque parcial, na linha do próprio modo, com o % depois do número.
function PercentInput({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  return (
    <span className="flex shrink-0 items-center gap-1 font-bold text-violet-200">
      <input type="number" min={1} max={100} value={value} aria-label="% dos itens perdidos" onChange={(event) => onChange(event.target.value)} className="w-16 border-4 border-[#3b2a4f] bg-[#0b0710] px-1 py-1 text-center text-white outline-none focus:border-[#c084fc]" />
      %
    </span>
  );
}
