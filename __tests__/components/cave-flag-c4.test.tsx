import { render } from "@testing-library/react";
import { CaveTile } from "@/app/components/cave/cave-tile";
import { CaveView } from "@/app/components/cave/cave-view";
import { VIEW_HEIGHT, VIEW_WIDTH, type PlayerView } from "@/app/types/cave";

function viewWith(rows: string[], charges?: { x: number; y: number }[]): PlayerView {
  return {
    rows,
    origin: { x: 0, y: 0 },
    players: [],
    self: { username: "robin", team: "vermelho", facing: "right", weapon: null, weaponType: null, steps: 0, punches: 0, purchases: 0 },
    slots: [],
    slotDetails: [],
    projectiles: [],
    cracks: [],
    charges,
  } as unknown as PlayerView;
}

const rows = Array.from({ length: VIEW_HEIGHT }, () => ".".repeat(VIEW_WIDTH));
const withChars = (y: number, text: string) => rows.map((row, i) => (i === y ? text + row.slice(text.length) : row));

describe("bandeira e C4 desenhados", () => {
  it("@spec:AC-148 bandeira vermelha e azul sobre o chão, na janela", () => {
    const { container } = render(<CaveView view={viewWith(withChars(1, "rb"))} username="robin" />);
    // A grade diz o que o PixiJS pinta em cada célula (a mesma tilePropsAt).
    expect(container.querySelector('[data-x="0"][data-y="1"]')).toHaveAttribute("data-tile", "floor");
    expect(container.querySelector('[data-x="0"][data-y="1"]')).toHaveAttribute("data-flag", "vermelho");
    expect(container.querySelector('[data-x="1"][data-y="1"]')).toHaveAttribute("data-flag", "azul");
    expect(container.querySelectorAll('[data-cell="."][data-flag]')).toHaveLength(0);
  });

  it("@spec:AC-148 bandeira em célula só explorada (memória) continua desenhada", () => {
    const { container } = render(<CaveTile kind="floor" x={1} y={1} flag="azul" />);
    expect(container.querySelector('[data-part="floor"]')).toBeInTheDocument();
    expect(container.querySelector('[data-flag="azul"]')).toBeInTheDocument();
  });

  it("@spec:AC-145 C4 plantado visível aparece desenhado na célula", () => {
    const { container } = render(<CaveView view={viewWith(rows, [{ x: 4, y: 3 }])} username="robin" />);
    // Pixel art (54a04c4): o bloco de C4 da folha de itens.
    expect(container.querySelectorAll("[data-c4]")).toHaveLength(1);
    expect(container.querySelector('[data-at="4,3"] [data-c4] [data-item-icon="c4"]')).toBeInTheDocument();
    expect(container.querySelector('[data-x="4"][data-y="3"]')).toHaveAttribute("data-charge", "true");
  });
});
