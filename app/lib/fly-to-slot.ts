// Compra na loja: o ícone do item pula, sobe um pouco e desce voando até onde ele
// foi parar (um espaço da barra de armas, ou o contador de munição ao lado da vida),
// e o destino dá uma pulsada. Só aparência: a compra em si é o servidor que decide.
import type { AmmoKind } from "@/app/types/resources";

const FLY_MS = 900;
const HOP_PX = 70;
const LABEL_RISE_PX = 28;

// `slotNumber` 0: a barra está cheia e o item vai para a mochila (o botão dela ao lado da barra).
export function flyToSlot(icon: HTMLElement, slotNumber: number): void {
  const target = document.querySelector<HTMLElement>(slotNumber === 0 ? "[data-backpack-button]" : `[data-slot="${slotNumber}"]`);
  flyTo(icon, target);
}

// Pacote de munição: o ícone voa até o contador do tipo comprado, lá embaixo, e mostra "+quantas".
export function flyToAmmo(icon: HTMLElement, kind: AmmoKind, amount: number): void {
  flyTo(icon, document.querySelector<HTMLElement>(`[data-reserve="${kind}"]`), `+${amount}`);
}

function flyTo(icon: HTMLElement, target: HTMLElement | null, label?: string): void {
  if (!target || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  const from = icon.getBoundingClientRect();
  const to = target.getBoundingClientRect();
  const flying = icon.cloneNode(true) as HTMLElement;
  Object.assign(flying.style, {
    position: "fixed",
    left: `${from.left}px`,
    top: `${from.top}px`,
    width: `${from.width}px`,
    height: `${from.height}px`,
    zIndex: "60",
    pointerEvents: "none",
    transformOrigin: "center",
  });
  document.body.appendChild(flying);

  const dx = to.left + to.width / 2 - (from.left + from.width / 2);
  const dy = to.top + to.height / 2 - (from.top + from.height / 2);
  const landed = Math.min(1, (to.width * 0.6) / from.width);
  const flight = flying.animate(
    [
      { transform: "translate(0, 0) scale(1)", offset: 0, easing: "ease-out" },
      { transform: `translate(0, ${-HOP_PX}px) scale(1.3)`, offset: 0.3, easing: "ease-in" },
      { transform: "translate(0, 0) scale(1.1)", offset: 0.5, easing: "ease-in" },
      { transform: `translate(${dx}px, ${dy}px) scale(${landed})`, opacity: 1, offset: 0.95 },
      { transform: `translate(${dx}px, ${dy}px) scale(${landed})`, opacity: 0, offset: 1 },
    ],
    { duration: FLY_MS, fill: "forwards" },
  );
  flight.onfinish = () => {
    flying.remove();
    target.animate([{ transform: "scale(1)" }, { transform: "scale(1.3)" }, { transform: "scale(1)" }], { duration: 350, easing: "ease-out" });
    if (label) showLabel(label, to);
  };
}

// "+12" sobe do contador e some: a loja cobre a tela quase toda, então o número precisa ficar por cima dela.
function showLabel(text: string, at: DOMRect): void {
  const label = document.createElement("span");
  label.textContent = text;
  label.setAttribute("aria-hidden", "true");
  Object.assign(label.style, {
    position: "fixed",
    left: `${at.left + at.width / 2}px`,
    top: `${at.top}px`,
    zIndex: "60",
    pointerEvents: "none",
    fontWeight: "800",
    fontSize: "16px",
    color: "#fcd34d",
    textShadow: "1px 1px 0 #000, -1px -1px 0 #000, 1px -1px 0 #000, -1px 1px 0 #000",
    transform: "translateX(-50%)",
  });
  document.body.appendChild(label);
  const rise = label.animate(
    [
      { transform: "translate(-50%, 0)", opacity: 1 },
      { transform: `translate(-50%, ${-LABEL_RISE_PX}px)`, opacity: 0 },
    ],
    { duration: FLY_MS, easing: "ease-out", fill: "forwards" },
  );
  rise.onfinish = () => label.remove();
}
