import { act, fireEvent, render, renderHook, screen, within } from "@testing-library/react";
import { GameMenu } from "@/app/components/cave/game-menu";
import { useGameMenu } from "@/app/hooks/use-game-menu";
import { useOpenSound } from "@/app/hooks/use-ui-sounds";
import { playLocalSound } from "@/app/lib/sound-player";
import type { RosterEntry } from "@/app/types/cave";

jest.mock("@/app/lib/sound-player", () => ({ playLocalSound: jest.fn(), playHeardSounds: jest.fn(), preloadSounds: jest.fn() }));

const roster: RosterEntry[] = [{ username: "ana", team: "vermelho", kills: 0, deaths: 0, captures: 0, ping: 1 }];

function renderMenu(overrides: Partial<Parameters<typeof GameMenu>[0]> = {}) {
  const props = { showCheats: true, onCheats: jest.fn(), onSwitchTeam: jest.fn(), onLeave: jest.fn(), onClose: jest.fn(), roster, self: "ana", ...overrides };
  render(<GameMenu {...props} />);
  return { props, menu: within(screen.getByRole("dialog", { name: "Menu" })) };
}

const emblem = (button: HTMLElement) => button.querySelector("[data-item-icon]")?.getAttribute("data-item-icon");

describe("be53 — menu da partida no estilo da loja", () => {
  it("@spec:AC-509 o topo do menu é a faixa escura da loja, com MENU em branco e o fechar quadrado", () => {
    const { props, menu } = renderMenu();
    const header = menu.getByRole("banner");
    expect(header).toHaveClass("bg-cave-void/80");
    const title = within(header).getByRole("heading", { name: "Menu" });
    expect(title).toHaveClass("text-2xl", "text-white", "uppercase");

    const close = within(header).getByRole("button", { name: "Fechar o menu" });
    expect(close).toHaveClass("h-10", "w-10", "border-4", "border-cave-stone", "bg-cave-panel", "hover:border-red-400", "hover:bg-red-900/70");
    expect(header.lastElementChild).toBe(close);
    fireEvent.click(close);
    expect(props.onClose).toHaveBeenCalledTimes(1);
  });

  it("@spec:AC-510 os botões são como as categorias da loja: emblema, nome, borda de pedra e plaquinha dos cheats", () => {
    const { menu } = renderMenu({ cheatsOn: 2 });
    const options = menu.getByRole("navigation", { name: "Opções da sala" });
    const [cheats, team, leave] = within(options).getAllByRole("button");

    expect(cheats).toHaveAccessibleName("Cheats 2");
    expect(cheats).not.toHaveTextContent("(2)");
    expect(within(cheats).getByText("2")).toHaveClass("text-cave-gold");
    expect(team).toHaveAccessibleName("Trocar de time");
    expect(leave).toHaveAccessibleName("Sair da sala");

    for (const button of [cheats, team, leave]) {
      expect(emblem(button)).toBeTruthy();
      expect(button).toHaveClass("flex", "border-4");
      expect(button.querySelector("span.uppercase")).not.toBeNull();
      // Estados do AC-106: clareia, afunda e apaga desativado.
      expect(button).toHaveClass("hover:brightness-125", "active:translate-y-0.5", "disabled:opacity-40", "disabled:cursor-not-allowed");
    }
    expect(cheats).toHaveClass("border-cave-stone-dark", "bg-cave-void/85");
    expect(team).toHaveClass("border-cave-stone-dark", "bg-cave-void/85");
    expect(leave).toHaveClass("border-red-950", "bg-red-950/70");
    expect([emblem(cheats), emblem(team), emblem(leave)]).toEqual(["pocoes", "mundo", "fechar"]);
  });

  it("@spec:AC-510 sem cheats ligados, o botão não mostra plaquinha", () => {
    const { menu } = renderMenu({ cheatsOn: 0 });
    expect(menu.getByRole("button", { name: "Cheats" }).textContent).toBe("Cheats");
  });

  it("@spec:AC-511 a tabela da sala fica num painel escuro com borda de pedra, ocupando o resto da largura", () => {
    const { menu } = renderMenu();
    const table = menu.getByRole("table", { name: "Jogadores da sala" });
    const panel = table.parentElement!;
    expect(panel).toHaveAttribute("data-menu-panel");
    expect(panel).toHaveClass("border-4", "border-cave-stone-dark", "bg-cave-void/80", "flex-1");
  });

  it("@spec:AC-512 o menu abre e fecha com os sons da loja, uma vez cada", () => {
    const play = playLocalSound as jest.Mock;
    play.mockClear();
    // O mesmo par de linhas do page.tsx: o estado do menu e o som de abrir e fechar.
    const { result } = renderHook(() => {
      const menu = useGameMenu();
      useOpenSound(menu.open);
      return menu;
    });
    expect(play).not.toHaveBeenCalled();
    act(() => result.current.setOpen(true));
    expect(play.mock.calls).toEqual([["menu-abre"]]);
    act(() => result.current.setOpen(false));
    expect(play.mock.calls).toEqual([["menu-abre"], ["menu-fecha"]]);
  });
});
