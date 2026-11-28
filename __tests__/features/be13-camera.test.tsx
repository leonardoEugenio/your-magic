import { render } from "@testing-library/react";
import { CaveView } from "@/app/components/cave/cave-view";
import { VIEW_HEIGHT, VIEW_WIDTH, type PlayerView, type VisiblePlayer } from "@/app/types/cave";

function viewAt(originX: number, originY: number, steps: number, players: VisiblePlayer[] = []): PlayerView {
  const rows = Array.from({ length: VIEW_HEIGHT }, () => ".".repeat(VIEW_WIDTH));
  return {
    rows,
    origin: { x: originX, y: originY },
    players,
    self: { username: "robin", team: "vermelho", facing: "right", weapon: null, weaponType: null, steps, punches: 0, forges: 0, health: 100, dashes: 0 },
    slots: [],
    slotDetails: [],
    selectedSlot: 0,
    points: 0,
    team: "vermelho",
    arrowAngle: 0,
    projectiles: [],
    cracks: [],
  };
}

const ana = (x: number): VisiblePlayer => ({
  username: "ana",
  team: "azul",
  facing: "right",
  weapon: null,
  weaponType: null,
  steps: x,
  punches: 0,
  forges: 0, health: 100, dashes: 0,
  x,
  y: 3,
});

const camera = (container: HTMLElement) => container.querySelector<HTMLElement>("[data-cave-camera]")!;

describe("be13 — câmera contínua", () => {
  it("@spec:AC-150 outro jogador andando continua o mesmo desenho e desliza até a nova célula em 100 ms", () => {
    const { container, rerender } = render(<CaveView view={viewAt(0, 0, 0, [ana(3)])} username="robin" />);
    const before = container.querySelector<HTMLElement>('[data-sprite-of="ana"]')!;
    const from = before.style.transform;

    rerender(<CaveView view={viewAt(0, 0, 0, [ana(4)])} username="robin" />);

    const after = container.querySelector<HTMLElement>('[data-sprite-of="ana"]')!;
    expect(after).toBe(before);
    expect(after.style.transform).not.toBe(from);
    expect(after.style.transition).toBe("transform 100ms linear");
    expect(after.querySelector('[data-player="other"]')).toBeInTheDocument();
  });

  it("@spec:AC-151 um passo desliza a câmera; saltar mais de uma célula vai direto, sem deslizar", () => {
    const { container, rerender } = render(<CaveView view={viewAt(0, 0, 0)} username="robin" />);
    rerender(<CaveView view={viewAt(1, 0, 1)} username="robin" />);
    expect(camera(container).style.transition).toBe("transform 100ms linear");
    const afterStep = camera(container).style.transform;

    rerender(<CaveView view={viewAt(40, 25, 1)} username="robin" />);
    expect(camera(container).style.transition).toBe("none");
    expect(camera(container).style.transform).not.toBe(afterStep);

    // O passo seguinte volta a deslizar.
    rerender(<CaveView view={viewAt(41, 25, 2)} username="robin" />);
    expect(camera(container).style.transition).toBe("transform 100ms linear");
  });
});
