import { render, screen } from "@testing-library/react";
import { CaveView } from "@/app/components/cave/cave-view";
import { VIEW_HEIGHT, VIEW_WIDTH, type PlayerView } from "@/app/types/cave";

function view(): PlayerView {
  return {
    rows: Array.from({ length: VIEW_HEIGHT }, () => ".".repeat(VIEW_WIDTH)),
    origin: { x: 0, y: 0 },
    players: [],
    self: { username: "robin", team: "vermelho", facing: "right", weapon: "Arco", weaponType: "projetil", steps: 0, punches: 0, forges: 0, health: 100, dashes: 0 },
    slots: [],
    slotDetails: [],
    selectedSlot: 0,
    points: 0,
    team: "vermelho",
    arrowAngle: 0,
    projectiles: [{ x: 12, y: 7, direction: "right", weaponType: "projetil" }],
    cracks: [],
  };
}

describe("projétil na caverna", () => {
  it("@spec:AC-076 o projétil aparece na célula onde está, com o desenho do tipo e a direção do voo", () => {
    const { container } = render(<CaveView view={view()} username="robin" />);
    // Preso ao mapa, na camada da câmera: a célula (12, 7) da janela com origem (0, 0).
    const spot = container.querySelector('[data-cave-camera] [data-at="12,7"]');
    const projectile = screen.getByRole("img", { name: "Projétil" });
    expect(spot).toContainElement(projectile);
    expect(projectile).toHaveAttribute("data-projectile", "projetil");
    expect(projectile).toHaveAttribute("data-direction", "right");
  });
});
