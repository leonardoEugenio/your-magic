import { render } from "@testing-library/react";
import { CaveView } from "@/app/components/cave/cave-view";
import { advance, CELLS_PER_MS, createMover, setTarget } from "@/app/lib/smooth-motion";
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

// Simula quadros de 16 ms e devolve a posição a cada quadro.
function frames(mover: ReturnType<typeof createMover>, count: number) {
  const positions: number[] = [];
  for (let i = 0; i < count; i++) {
    advance(mover, 16);
    positions.push(mover.x);
  }
  return positions;
}

describe("be13 — câmera contínua (laço de quadros da be15)", () => {
  it("@spec:AC-150 outro jogador andando continua o mesmo desenho e desliza até a nova célula em 200 ms", () => {
    const { container, rerender } = render(<CaveView view={viewAt(0, 0, 0, [ana(3)])} username="robin" />);
    const before = container.querySelector<HTMLElement>('[data-sprite-of="ana"]')!;
    rerender(<CaveView view={viewAt(0, 0, 0, [ana(4)])} username="robin" />);
    const after = container.querySelector<HTMLElement>('[data-sprite-of="ana"]')!;
    expect(after).toBe(before);
    expect(after.querySelector('[data-player="other"]')).toBeInTheDocument();

    // O laço de quadros leva o boneco da célula 3 à 4 na velocidade do servidor
    // (5 células/s, movimento livre): 200 ms, sem pular.
    const mover = createMover(3, 3);
    setTarget(mover, 4, 3);
    const positions = frames(mover, 13);
    expect(positions[10]).toBeLessThan(4); // 176 ms: ainda no caminho
    expect(positions[12]).toBe(4); // 208 ms: chegou
  });

  it("@spec:AC-151 um passo desliza a câmera; saltar mais de uma célula vai direto, sem deslizar", () => {
    const camera = createMover(0, 0);
    setTarget(camera, 1, 0);
    expect(camera.x).toBe(0); // passo: desliza
    advance(camera, 50);
    expect(camera.x).toBeCloseTo(50 * CELLS_PER_MS);

    setTarget(camera, 40, 25);
    expect(camera).toMatchObject({ x: 40, y: 25 }); // salto: direto

    setTarget(camera, 41, 25);
    expect(camera.x).toBe(40); // o passo seguinte volta a deslizar
  });
});
