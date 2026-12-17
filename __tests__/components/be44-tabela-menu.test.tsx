import { render, screen, within } from "@testing-library/react";
import { GameMenu } from "@/app/components/cave/game-menu";
import type { RosterEntry } from "@/app/types/cave";

const roster: RosterEntry[] = [
  { username: "ana", team: "vermelho", kills: 3, deaths: 1, captures: 1, ping: 42 },
  { username: "bia", team: "azul", kills: 0, deaths: 2, captures: 0 },
];

function renderMenu() {
  render(<GameMenu showCheats onCheats={jest.fn()} onSwitchTeam={jest.fn()} onLeave={jest.fn()} onClose={jest.fn()} roster={roster} self="bia" />);
  return within(screen.getByRole("dialog", { name: "Menu" }));
}

describe("be44 — tabela de jogadores no menu", () => {
  it("@spec:AC-448 ao lado dos botões, a tabela Nome | Time | Abates | Mortes | Capturas | Ping, uma linha por jogador", () => {
    const menu = renderMenu();
    const table = menu.getByRole("table", { name: "Jogadores da sala" });
    expect(within(table).getAllByRole("columnheader").map((th) => th.textContent)).toEqual(["Nome", "Time", "Abates", "Mortes", "Capturas", "Ping"]);

    const rows = within(table).getAllByRole("row").slice(1);
    expect(rows.map((row) => within(row).getAllByRole("cell").map((td) => td.textContent))).toEqual([
      ["ana", "Vermelho", "3", "1", "1", "42 ms"],
      ["bia", "Azul", "0", "2", "0", "–"],
    ]);

    // Os botões continuam no menu, junto da tabela (lado a lado na tela larga, empilhados na estreita).
    const options = menu.getByRole("navigation", { name: "Opções da sala" });
    expect(options.parentElement).toBe(table.parentElement!.parentElement);
    expect(options.parentElement).toHaveClass("flex-col", "md:flex-row");
  });

  it("@spec:AC-448 a linha de quem olha vem destacada e o time na cor dele", () => {
    const table = renderMenu().getByRole("table", { name: "Jogadores da sala" });
    const [ana, bia] = within(table).getAllByRole("row").slice(1);
    expect(bia).toHaveAttribute("data-self", "true");
    expect(ana).not.toHaveAttribute("data-self");
    expect(within(ana).getByText("Vermelho")).toHaveClass("text-red-400");
    expect(within(bia).getByText("Azul")).toHaveClass("text-sky-400");
  });
});
