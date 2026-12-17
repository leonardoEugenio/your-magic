import type { TurretReloadView } from "@/app/types/turret";
import { HelpBalloon } from "@/app/components/cave/help-balloon";

// Texto do convite de recarga da torreta (be39, ASM-276): com munição no armazém, o que F faz; sem, o aviso.
export function turretReloadText({ amount, affordable }: TurretReloadView): string {
  return affordable ? `F para recarregar ${amount} balas (munição média do armazém)` : "Sem munição média no armazém";
}

// Perto de uma torreta do próprio time, o convite aparece num balão em cima dela (be44); sem munição
// no armazém, em vermelho.
export function TurretReloadHint({ reload }: { reload?: TurretReloadView }) {
  if (!reload) return null;
  return <HelpBalloon hud="turret-reload" tone={reload.affordable ? "action" : "danger"} text={turretReloadText(reload)} at={reload.at} />;
}
