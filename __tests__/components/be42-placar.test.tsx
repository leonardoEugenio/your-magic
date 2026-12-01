import { render, screen } from "@testing-library/react";
import { ScoreBoard } from "@/app/components/cave/score-board";
import type { PlayerView } from "@/app/types/cave";

const viewWith = (extra: Partial<PlayerView>) => ({ team: "vermelho", ...extra }) as PlayerView;

describe("be42 — placar na tela", () => {
  it("@spec:AC-424 mostra o placar dos dois times e a meta durante a partida", () => {
    render(<ScoreBoard view={viewWith({ score: { vermelho: 1, azul: 0, target: 3 } })} />);
    const board = screen.getByRole("status", { name: "Placar: Vermelho 1, Azul 0, vence com 3" });
    expect(board).toHaveTextContent("Vermelho1 × 0Azul· vence com 3");
  });

  it("@spec:AC-424 some na tela de vitória e derrota", () => {
    const match = { winner: "azul", scorer: "morgana", at: { x: 0, y: 0 }, players: [], restartMs: 15_000 } as const;
    const { container } = render(<ScoreBoard view={viewWith({ score: { vermelho: 0, azul: 3, target: 3 }, match: { ...match, players: [] } })} />);
    expect(container).toBeEmptyDOMElement();
  });
});
