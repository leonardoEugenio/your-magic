import { act, fireEvent, render, renderHook, screen, within } from "@testing-library/react";
import { CaveHud } from "@/app/components/cave/cave-hud";
import { GameMenu } from "@/app/components/cave/game-menu";
import { useGameMenu, useGameMenuKey } from "@/app/hooks/use-game-menu";
import { SHEETS } from "@/app/lib/sprites";
import type { PlayerView } from "@/app/types/cave";

const view = { points: 12, industrial: 3, cheats: [], score: { vermelho: 1, azul: 0, target: 3 } } as unknown as PlayerView;

const pressEscape = () => act(() => void fireEvent.keyDown(window, { key: "Escape" }));

// O menu com o Esc, como a página liga: `blocked` diz se outra coisa está aberta.
function useMenuWithEscape(blocked: boolean, closeOthers: () => void) {
  const menu = useGameMenu();
  useGameMenuKey(menu, blocked, closeOthers);
  return menu;
}

function renderMenu(overrides: Partial<Parameters<typeof GameMenu>[0]> = {}) {
  const props = { showCheats: true, onCheats: jest.fn(), onSwitchTeam: jest.fn(), onLeave: jest.fn(), onClose: jest.fn(), ...overrides };
  render(<GameMenu {...props} />);
  return props;
}

describe("be44 — topo e menu do jogo", () => {
  it("@spec:AC-435 o topo em pixel art: barra de pedra, FPS/ping na pílula de pedra, recursos na dourada, o placar no meio e o botão dourado do menu", () => {
    render(<CaveHud view={view} />);
    const top = screen.getByRole("banner");
    const frames = (root: Element) => Array.from(root.querySelectorAll("[data-item-icon]")).map((el) => el.getAttribute("data-item-icon"));

    // A barra de pedra com friso dourado e os losangos.
    expect(frames(top)).toEqual(expect.arrayContaining(["trilho", "losango"]));

    const perf = top.querySelector("[data-perf-stats]")!;
    expect(perf).toHaveTextContent(/FPS/);
    expect(perf).toHaveTextContent(/Ping/);
    expect(frames(perf.closest("div:not([data-perf-stats])")!)).toEqual(expect.arrayContaining(["pilula-esq", "pilula-meio", "pilula-dir"]));

    const resources = top.querySelector<HTMLElement>('[data-hud="own-resources"]')!;
    expect(frames(resources)).toEqual(expect.arrayContaining(["pilula-ouro-esq", "pilula-ouro-meio", "pilula-ouro-dir"]));
    expect(within(resources).getByLabelText("Materiais: 12")).toBeInTheDocument();
    expect(within(resources).getByLabelText("Material industrial: 3")).toBeInTheDocument();
    // A bússola para a bandeira inimiga saiu do jogo.
    expect(within(top).queryByRole("img", { name: /bandeira inimiga/ })).not.toBeInTheDocument();

    // O placar mora no meio do topo.
    expect(within(top).getByRole("status", { name: /Placar/ })).toBeInTheDocument();

    const menuButton = within(top).getByRole("button", { name: "Menu" });
    expect(top.lastElementChild).toBe(menuButton);
    expect(menuButton).toHaveAttribute("aria-expanded", "false");
    expect(frames(menuButton)).toEqual(["botao", "menu"]);
    const icon = menuButton.querySelector<HTMLElement>('[data-item-icon="menu"]')!;
    expect(icon.style.backgroundImage.replaceAll('"', "")).toBe(`url(${SHEETS.hudTopo.url})`);

    // "Cheats" e "Trocar de time" não ficam mais soltos no topo.
    expect(within(top).queryByRole("button", { name: /Cheats/ })).not.toBeInTheDocument();
    expect(within(top).queryByRole("button", { name: "Trocar de time" })).not.toBeInTheDocument();
  });

  it("@spec:AC-436 o ícone do topo pede para abrir o menu, que vem na moldura da loja com Cheats, Trocar de time e Sair da sala", () => {
    const onOpenMenu = jest.fn();
    const { rerender } = render(<CaveHud view={view} onOpenMenu={onOpenMenu} />);
    fireEvent.click(screen.getByRole("button", { name: "Menu" }));
    expect(onOpenMenu).toHaveBeenCalledTimes(1);
    rerender(<CaveHud view={view} menuOpen onOpenMenu={onOpenMenu} />);
    expect(screen.getByRole("button", { name: "Menu" })).toHaveAttribute("aria-expanded", "true");

    const props = renderMenu();
    const dialog = screen.getByRole("dialog", { name: "Menu" });
    // A moldura da loja: parede de pedra em volta e chão da caverna dentro (os ladrilhos de caverna.png).
    expect(dialog.style.backgroundColor).toBe("rgb(74, 53, 99)");
    const buttons = within(dialog).getAllByRole("button").map((button) => button.textContent || button.getAttribute("aria-label"));
    expect(buttons).toEqual(["Fechar o menu", "Cheats", "Trocar de time", "Sair da sala"]);
    expect(within(dialog).getByRole("button", { name: "Fechar o menu" }).querySelector('[data-item-icon="fechar"]')).toBeInTheDocument();

    fireEvent.click(within(dialog).getByRole("button", { name: "Fechar o menu" }));
    expect(props.onClose).toHaveBeenCalledTimes(1);
  });

  it("@spec:AC-436 em produção o menu não tem Cheats", () => {
    renderMenu({ showCheats: false });
    const dialog = screen.getByRole("dialog", { name: "Menu" });
    expect(within(dialog).queryByRole("button", { name: /Cheats/ })).not.toBeInTheDocument();
    expect(within(dialog).getByRole("button", { name: "Trocar de time" })).toBeInTheDocument();
    expect(within(dialog).getByRole("button", { name: "Sair da sala" })).toBeInTheDocument();
  });

  it("@spec:AC-436 Esc abre o menu sem nada aberto, e Esc de novo fecha", () => {
    const { result } = renderHook(() => useMenuWithEscape(false, () => {}));
    expect(result.current.open).toBe(false);
    pressEscape();
    expect(result.current.open).toBe(true);
    pressEscape();
    expect(result.current.open).toBe(false);
  });

  it("@spec:AC-437 cada botão do menu chama a sua ação: Cheats, Trocar de time e Sair da sala", () => {
    const props = renderMenu();
    fireEvent.click(screen.getByRole("button", { name: "Cheats" }));
    fireEvent.click(screen.getByRole("button", { name: "Trocar de time" }));
    fireEvent.click(screen.getByRole("button", { name: "Sair da sala" }));
    expect(props.onCheats).toHaveBeenCalledTimes(1);
    expect(props.onSwitchTeam).toHaveBeenCalledTimes(1);
    expect(props.onLeave).toHaveBeenCalledTimes(1);
    expect(props.onClose).not.toHaveBeenCalled();
  });

  it("@spec:AC-438 com outra coisa aberta, Esc fecha o que está aberto e o menu não abre", () => {
    const closeOthers = jest.fn();
    const { result, rerender } = renderHook(({ blocked }) => useMenuWithEscape(blocked, closeOthers), { initialProps: { blocked: true } });
    pressEscape();
    expect(result.current.open).toBe(false);
    expect(closeOthers).toHaveBeenCalledTimes(1);

    // Fechado o que estava aberto, o próximo Esc abre o menu.
    rerender({ blocked: false });
    pressEscape();
    expect(result.current.open).toBe(true);
    expect(closeOthers).toHaveBeenCalledTimes(1);
  });

  it("@spec:AC-438 o Esc que fechou o modo construção não abre o menu, mesmo se a página redesenhou antes", () => {
    // O modo construção fecha no Esc em fase de captura; a página redesenha (nada mais aberto) e só
    // então o ouvinte do menu vê a mesma tecla, que desceu antes de a tela ficar livre.
    const { result, rerender } = renderHook(({ blocked }) => useMenuWithEscape(blocked, () => {}), { initialProps: { blocked: true } });
    const pressedAt = performance.now() - 1;
    rerender({ blocked: false });
    const sameEscape = new KeyboardEvent("keydown", { key: "Escape" });
    Object.defineProperty(sameEscape, "timeStamp", { value: pressedAt });
    act(() => void window.dispatchEvent(sameEscape));
    expect(result.current.open).toBe(false);

    // Um Esc novo, depois disso, abre.
    const nextEscape = new KeyboardEvent("keydown", { key: "Escape" });
    Object.defineProperty(nextEscape, "timeStamp", { value: performance.now() + 1 });
    act(() => void window.dispatchEvent(nextEscape));
    expect(result.current.open).toBe(true);
  });

  it("@spec:AC-438 Esc num campo de texto não abre o menu", () => {
    const { result } = renderHook(() => useMenuWithEscape(false, () => {}));
    const input = document.createElement("textarea");
    document.body.appendChild(input);
    act(() => void fireEvent.keyDown(input, { key: "Escape" }));
    expect(result.current.open).toBe(false);
    input.remove();
  });
});
