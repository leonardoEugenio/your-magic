import { render, screen } from "@testing-library/react";
import { StatusBars } from "@/app/components/cave/status-bars";
import type { SlotView } from "@/app/types/weapon";

const PISTOL: SlotView = {
  name: "Pistola",
  weaponType: "projetil",
  description: "",
  price: 6,
  progress: 6,
  status: "pronta",
  ammo: 4,
  ammoCapacity: 6,
  ammoCost: 3,
};

// Filhos da faixa que ocupam espaço no layout (os de posição absoluta não contam).
function inFlowChildren(strip: HTMLElement): HTMLElement[] {
  return (Array.from(strip.children) as HTMLElement[]).filter((el) => getComputedStyle(el).position !== "absolute");
}

describe("aviso de recarga sem zoom (be26)", () => {
  it("@spec:AC-278 o aviso de recarga aparece por cima, sem ocupar espaço no rodapé", () => {
    const { container, rerender } = render(<StatusBars health={100} slot={PISTOL} />);
    const strip = container.querySelector("[data-hud='status-bars']") as HTMLElement;
    const before = inFlowChildren(strip);

    rerender(<StatusBars health={100} slot={{ ...PISTOL, ammo: 0 }} />);
    const alert = screen.getByRole("alert");
    expect(alert).toHaveTextContent("Sem munição: aperte R");

    // O aviso fica fora do fluxo, ancorado logo acima da faixa das barras.
    expect(getComputedStyle(strip).position).toBe("relative");
    expect(getComputedStyle(alert).position).toBe("absolute");
    expect(alert.style.bottom).toBe("100%");
    // O que ocupa espaço na faixa é o mesmo de antes: o rodapé não cresce, a caverna não encolhe.
    expect(inFlowChildren(strip)).toEqual(before);
  });
});
