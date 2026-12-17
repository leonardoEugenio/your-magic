import { render, screen } from "@testing-library/react";
import { GameAlert } from "@/app/components/cave/game-alert";

// be44: o card de evento desce logo abaixo do placar pendurado no topo.

describe("be44 — avisos abaixo do placar", () => {
  it("@spec:AC-456 o card de evento fica a 7,5 rem do topo em tela média (o placar vai até 112 px) e logo abaixo do topo em tela estreita", () => {
    render(<GameAlert code="FLAG_TAKEN" team="vermelho" onClose={() => {}} />);
    const holder = screen.getByRole("alert").parentElement!;
    expect(holder).toHaveClass("fixed", "top-16", "md:top-[7.5rem]");
  });
});
