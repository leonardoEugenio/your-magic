import type { SlotView } from "@/app/types/weapon";

type ForgeProgressProps = {
  // Prompt que a IA está transformando em arma (enquanto ela não responde).
  creating?: string;
  // Arma em construção, esperando pontos de matéria.
  pending?: SlotView;
};

// Barra que ocupa o lugar do campo da forja enquanto a arma é criada (be08).
// Primeiro mostra Criando seguido do prompt, depois o nome e o progresso da
// arma em construção, até ela ficar pronta.
export function ForgeProgress({ creating, pending }: ForgeProgressProps) {
  const label = creating !== undefined ? `Criando “${creating}”…` : `${pending?.name} ${pending?.progress}/${pending?.price}`;
  const percent = pending ? Math.round((pending.progress / pending.price) * 100) : null;
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={pending ? 0 : undefined}
      aria-valuemax={pending?.price}
      aria-valuenow={pending?.progress}
      className="relative h-8 flex-1 overflow-hidden rounded border border-purple-700 bg-neutral-200"
    >
      <span
        className={`absolute inset-y-0 left-0 bg-purple-600/70 ${percent === null ? "w-1/3 animate-pulse" : ""}`}
        style={percent === null ? undefined : { width: `${percent}%` }}
      />
      <span className="relative flex h-full items-center justify-center px-2 text-sm font-semibold text-black">{label}</span>
    </div>
  );
}
