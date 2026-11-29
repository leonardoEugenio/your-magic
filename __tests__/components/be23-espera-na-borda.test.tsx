import { readFileSync } from "node:fs";
import { act, render, screen } from "@testing-library/react";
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

describe("espera na borda da barra de munição (be23)", () => {
  // A barra de munição medida com 150 × 32 px: o traço tem 2 × (148 + 30) = 356 px de volta.
  const original = Element.prototype.getBoundingClientRect;
  beforeEach(() => {
    jest.useFakeTimers();
    Element.prototype.getBoundingClientRect = function () {
      return { width: 150, height: 32, x: 0, y: 0, top: 0, left: 0, right: 150, bottom: 32, toJSON() {} } as DOMRect;
    };
  });
  afterEach(() => {
    jest.useRealTimers();
    Element.prototype.getBoundingClientRect = original;
  });

  it("@spec:AC-266 a barra fica cinza e o traço contorna a borda até acabar a espera", () => {
    const { container } = render(<StatusBars health={100} slot={PISTOL} weaponWait={{ remainingMs: 600, totalMs: 600 }} />);
    const bar = screen.getByRole("progressbar", { name: "Munição" });
    expect(bar).toHaveAttribute("data-waiting", "true");
    expect(bar.style.filter).toContain("grayscale(1)");
    const stroke = container.querySelector("[data-part='wait-border'] rect") as SVGRectElement;
    expect(stroke.style.animationDuration).toBe("600ms");
    // Traço cinza claro (classe com a cor e o tracejado em globals.css).
    expect(stroke).toHaveClass("wait-border");
    expect(readFileSync("app/globals.css", "utf8")).toMatch(/\.wait-border\s*{[^}]*stroke:\s*#e5e7eb/);
    // Recém começou: o traço parte do zero (deslocado a volta inteira) e tem o tamanho da volta.
    expect(stroke.style.strokeDasharray).toBe("356 356");
    expect(stroke.style.getPropertyValue("--wait-from")).toBe("356px");

    act(() => jest.advanceTimersByTime(600));
    expect(container.querySelector("[data-part='wait-border']")).not.toBeInTheDocument();
    expect(bar).not.toHaveAttribute("data-waiting");
    expect(bar.style.filter).toBe("");
  });

  it("@spec:AC-266 a volta parte da fração que já tinha passado e a vida não fica cinza", () => {
    const { container } = render(<StatusBars health={100} slot={PISTOL} weaponWait={{ remainingMs: 150, totalMs: 600 }} />);
    const stroke = container.querySelector("[data-part='wait-border'] rect") as SVGRectElement;
    expect(container.querySelector("[data-part='wait-border']")).toHaveAttribute("data-wait-from", "0.75");
    expect(stroke.style.getPropertyValue("--wait-from")).toBe("89px");
    expect(stroke.style.animationDuration).toBe("150ms");
    expect(screen.getByRole("progressbar", { name: "Vida" })).not.toHaveAttribute("data-waiting");
  });

  it("@spec:AC-266 sem espera na view, não há traço nem cinza", () => {
    const { container } = render(<StatusBars health={100} slot={PISTOL} />);
    expect(container.querySelector("[data-part='wait-border']")).not.toBeInTheDocument();
    expect(screen.getByRole("progressbar", { name: "Munição" })).not.toHaveAttribute("data-waiting");
  });
});
