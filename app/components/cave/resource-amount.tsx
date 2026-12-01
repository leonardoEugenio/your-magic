import { ItemIcon } from "@/app/components/cave/item-icon";

// Um recurso com o ícone e a quantidade, numa linha só (o HUD de cima e o painel da base usam).
// `tone`: a cor do número (dourado nos seus, ciano nos da base).
type Props = { icon: string; label: string; amount: number; tone?: string };

export function ResourceAmount({ icon, label, amount, tone = "text-cave-gold" }: Props) {
  return (
    <span title={label} aria-label={`${label}: ${amount}`} data-resource-amount={icon} className="flex items-center gap-1">
      <ItemIcon frame={icon} className="h-5 w-5 shrink-0" />
      <strong className={`text-sm font-bold ${tone}`}>{amount}</strong>
    </span>
  );
}
