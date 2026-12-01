import { render, screen, within } from "@testing-library/react";
import { CaveHud } from "@/app/components/cave/cave-hud";
import { StatusBars } from "@/app/components/cave/status-bars";
import type { PlayerView } from "@/app/types/cave";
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

const PUNCH: SlotView = { ...PISTOL, name: "soco", weaponType: "corpo_a_corpo", ammo: null, ammoCapacity: null, ammoCost: null };

function fillWidth(label: string): string {
  const bar = screen.getByRole("progressbar", { name: label });
  return (bar.querySelector("[data-part='fill']") as HTMLElement).style.width;
}

describe("barras de status (be23)", () => {
  it("@spec:AC-261 vida com 2/3 e munição com 1/3, cada uma com ícone e moldura em pixel art", () => {
    const { container } = render(<StatusBars health={100} slot={PISTOL} />);
    const strip = container.querySelector("[data-hud='status-bars']") as HTMLElement;
    const [healthCell, ammoCell] = Array.from(strip.firstElementChild!.children) as HTMLElement[];
    expect(healthCell).toHaveClass("basis-2/3");
    expect(ammoCell).toHaveClass("basis-1/3");
    expect(within(healthCell).getByRole("progressbar", { name: "Vida" })).toBeInTheDocument();
    expect(within(ammoCell).getByRole("progressbar", { name: "Munição" })).toBeInTheDocument();
    // Ícone, moldura e preenchimento vêm da folha pixelada: vida com ícone, moldura em 3 partes e
    // preenchimento (5); munição com moldura e preenchimento (4) — antes dela vem a munição da
    // arma da mão (be44), da folha de itens, fora da barra.
    const pixelated = Array.from(strip.querySelectorAll<HTMLElement>("[data-bar] span")).filter((el) => el.style.imageRendering === "pixelated");
    expect(pixelated.length).toBeGreaterThanOrEqual(9);
    expect(pixelated.every((el) => el.style.backgroundImage.includes("/sprites/hud/status.png"))).toBe(true);
    // Cheia de ponta a ponta do vão: o preenchimento começa 2 px (× 2) dentro da ponta da moldura, não depois dela.
    const fillArea = (healthCell.querySelector("[data-part='fill']") as HTMLElement).parentElement!;
    expect([fillArea.style.left, fillArea.style.right]).toEqual(["4px", "4px"]);
  });

  it("@spec:AC-262 a barra de vida mostra a vida atual (66,6 vira 67) e vazia com 0", () => {
    const { rerender } = render(<StatusBars health={66.6} slot={PUNCH} />);
    const bar = screen.getByRole("progressbar", { name: "Vida" });
    expect(bar).toHaveAttribute("aria-valuenow", "67");
    expect(bar).toHaveAttribute("aria-valuemax", "100");
    expect(bar).toHaveTextContent("67");
    expect(fillWidth("Vida")).toBe("67%");
    rerender(<StatusBars health={0} slot={PUNCH} />);
    expect(fillWidth("Vida")).toBe("0%");
  });

  it("@spec:AC-263 a barra de munição mostra a carga, ∞ sem munição e o aviso com a carga em 0", () => {
    const { rerender } = render(<StatusBars health={100} slot={PISTOL} />);
    const bar = screen.getByRole("progressbar", { name: "Munição" });
    expect(bar).toHaveAttribute("aria-valuenow", "4");
    expect(bar).toHaveAttribute("aria-valuemax", "6");
    expect(bar).toHaveTextContent("4/6");
    expect(parseFloat(fillWidth("Munição"))).toBeCloseTo((4 / 6) * 100);
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();

    rerender(<StatusBars health={100} slot={PUNCH} />);
    expect(screen.getByRole("progressbar", { name: "Munição" })).toHaveTextContent("∞");
    expect(fillWidth("Munição")).toBe("100%");

    rerender(<StatusBars health={100} slot={{ ...PISTOL, ammo: 0 }} />);
    expect(fillWidth("Munição")).toBe("0%");
    const alert = screen.getByRole("alert");
    expect(alert).toHaveTextContent("Sem munição: aperte R");
    // O aviso fica em cima das barras.
    const ammoBar = screen.getByRole("progressbar", { name: "Munição" });
    expect(alert.compareDocumentPosition(ammoBar) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it("@spec:AC-264 o HUD de cima não tem a vida e o texto de munição não aparece", () => {
    const view = {
      self: { username: "a", team: "vermelho", facing: "right", weapon: null, weaponType: null, steps: 0, punches: 0, forges: 0, health: 50, dashes: 0 },
      points: 0,
      arrowAngle: 0,
    } as unknown as PlayerView;
    const { container } = render(<CaveHud view={view} onSwitchTeam={() => {}} />);
    expect(container.querySelector("[data-hud='top']")).toBeInTheDocument();
    expect(screen.queryByRole("progressbar", { name: "Vida" })).not.toBeInTheDocument();

    render(<StatusBars health={50} slot={PISTOL} />);
    expect(screen.queryByText(/R recarrega/)).not.toBeInTheDocument();
    expect(screen.queryByText(/Munição 4\/6/)).not.toBeInTheDocument();
  });
});
