import { MAX_HEALTH } from "@/app/types/cave";

type HealthBarProps = {
  health: number;
  // "hud": barra larga com o texto "Vida 67/100" · "sprite": barrinha em cima do boneco.
  variant?: "hud" | "sprite";
};

// Verde com mais da metade, amarelo até um quarto, vermelho abaixo disso.
function barColor(percent: number): string {
  if (percent > 50) return "bg-emerald-500";
  if (percent > 25) return "bg-amber-400";
  return "bg-red-500";
}

// Barra de vida (be15). A vida pode ter casas decimais; a tela mostra arredondado para cima.
export function HealthBar({ health, variant = "hud" }: HealthBarProps) {
  const shown = Math.ceil(Math.max(0, Math.min(MAX_HEALTH, health)));
  const percent = (shown / MAX_HEALTH) * 100;
  const fill = (
    <span
      data-part="health-fill"
      className={`block h-full rounded-full transition-[width] duration-150 ${barColor(percent)}`}
      style={{ width: `${percent}%` }}
    />
  );

  if (variant === "sprite") {
    return (
      <span
        role="progressbar"
        aria-label="Vida"
        aria-valuemin={0}
        aria-valuemax={MAX_HEALTH}
        aria-valuenow={shown}
        data-health={shown}
        className="pointer-events-none block h-1 w-full overflow-hidden rounded-full border border-black/70 bg-black/60"
      >
        {fill}
      </span>
    );
  }

  return (
    <div className="flex min-w-0 items-center gap-2 rounded-full border-2 border-cave-stone/80 bg-cave-panel/80 px-3 py-1">
      <span className="hidden sm:inline">Vida</span>
      <span
        role="progressbar"
        aria-label="Vida"
        aria-valuemin={0}
        aria-valuemax={MAX_HEALTH}
        aria-valuenow={shown}
        data-health={shown}
        className="block h-3 w-16 overflow-hidden rounded-full border border-black/70 bg-black/60 sm:w-28"
      >
        {fill}
      </span>
      <strong className="font-bold tabular-nums text-white">
        {shown}
        <span className="hidden sm:inline">/{MAX_HEALTH}</span>
      </strong>
    </div>
  );
}
