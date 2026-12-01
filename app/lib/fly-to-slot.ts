// Compra na loja: o ícone do item pula, sobe um pouco e desce voando até o
// espaço da barra de armas onde ele foi parar, e o espaço dá uma pulsada.
// Só aparência: a compra em si é o servidor que decide.

const FLY_MS = 900;
const HOP_PX = 70;

// `slotNumber` 0: a barra está cheia e o item vai para a mochila (o botão dela ao lado da barra).
export function flyToSlot(icon: HTMLElement, slotNumber: number): void {
  const target = document.querySelector<HTMLElement>(slotNumber === 0 ? "[data-backpack-button]" : `[data-slot="${slotNumber}"]`);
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
  };
}
