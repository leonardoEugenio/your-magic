import type { TurretReloadView } from "@/app/types/turret";

// Texto do convite de recarga da torreta (be39, ASM-276): com saldo, o que F faz; sem, o aviso.
export function turretReloadText({ amount, matter, industrial, affordable }: TurretReloadView): string {
  return affordable ? `F para recarregar ${amount} por ${matter} materiais + ${industrial} industriais` : "Materiais insuficientes";
}

// Perto de uma torreta do próprio time, o convite aparece embaixo do boneco (a view só o traz aí).
export function TurretReloadHint({ reload }: { reload?: TurretReloadView }) {
  if (!reload) return null;
  return (
    <p
      role="status"
      data-hud="turret-reload"
      className={`pointer-events-none fixed bottom-28 left-1/2 z-20 -translate-x-1/2 rounded-full border-2 border-cave-stone/80 bg-cave-panel/85 px-4 py-1.5 text-sm font-semibold ${reload.affordable ? "text-cave-gold" : "text-red-400"}`}
    >
      {turretReloadText(reload)}
    </p>
  );
}
