import type { PlayerView, Position } from "@/app/types/cave";
import { HelpBalloon } from "@/app/components/cave/help-balloon";

// Convite do F perto de uma estrutura da própria casa (sem torreta por perto, que usa o mesmo F):
// a loja, onde se compra, ou o armazém, onde se guardam materiais e munições.
function hintText(view: PlayerView): string | null {
  if (view.shopNear) return "F: abrir a loja";
  if (!view.warehouse?.near) return null;
  return view.plantedCharges ? "Armazém: Tab abre · F detona o C4" : "F ou Tab: abrir o armazém";
}

// be44: a loja do próprio time mais perto de quem olha (o balão fica em cima dela).
function ownShop(view: PlayerView): Position | undefined {
  const self = view.selfAt ?? view.origin;
  const shops = (view.houses ?? []).filter((house) => house.team === view.team).map((house) => house.shop);
  return shops.sort((a, b) => Math.hypot(a.x - self.x, a.y - self.y) - Math.hypot(b.x - self.x, b.y - self.y))[0];
}

// be44: o convite vira um balão em cima da loja ou do armazém.
export function InteractHint({ view }: { view: PlayerView }) {
  const text = view.turretReload ? null : hintText(view);
  if (!text) return null;
  const at = view.shopNear ? ownShop(view) : view.warehouse?.at;
  return <HelpBalloon hud="interact-hint" tone="action" text={text} at={at} />;
}
