import { ItemIcon } from "@/app/components/cave/item-icon";
import { ResourceAmount } from "@/app/components/cave/resource-amount";
import type { PlayerView } from "@/app/types/cave";

const CYAN = "text-cyan-300";

// O que o armazém guarda, num quadro do lado esquerdo: os materiais (de construção) separados das
// munições. Só aparece dentro da área de construção da base: de fora, a view nem traz o armazém.
export function BaseStock({ view }: { view: PlayerView }) {
  const warehouse = view.warehouse;
  if (!warehouse || view.match) return null;
  return (
    <aside aria-label="Armazém" data-hud="base-stock" className="pointer-events-none absolute left-2 top-10 z-20 flex flex-col gap-1.5 border-2 border-cave-stone/80 bg-cave-panel/85 px-2.5 py-1.5 text-xs text-violet-200 shadow-[0_0_10px_rgba(34,211,238,0.25)]">
      <h2 className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-widest text-cave-gold">
        <ItemIcon frame="armazem" className="h-5 w-5" />
        Armazém
      </h2>
      <div className="flex items-center gap-2" data-group="materiais">
        <span className="w-16 text-[10px] uppercase tracking-widest text-violet-300">Materiais</span>
        <ResourceAmount icon="material" label="Materiais" amount={warehouse.points} tone={CYAN} />
        <ResourceAmount icon="industrial" label="Material industrial" amount={warehouse.industrial} tone={CYAN} />
      </div>
      <div className="flex items-center gap-2" data-group="municoes">
        <span className="w-16 text-[10px] uppercase tracking-widest text-violet-300">Munições</span>
        <ResourceAmount icon="municao-leve" label="Munição leve" amount={warehouse.ammoStock.leve} tone={CYAN} />
        <ResourceAmount icon="municao-media" label="Munição média" amount={warehouse.ammoStock.media} tone={CYAN} />
        <ResourceAmount icon="municao-pesada" label="Munição pesada" amount={warehouse.ammoStock.pesada} tone={CYAN} />
      </div>
    </aside>
  );
}
