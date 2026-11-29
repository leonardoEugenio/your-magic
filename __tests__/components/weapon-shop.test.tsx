import { fireEvent, render, screen, within } from "@testing-library/react";
import { WeaponShop } from "@/app/components/cave/weapon-shop";
import { SHOP_ITEMS } from "@/app/game/shop";

function renderShop(props: Partial<Parameters<typeof WeaponShop>[0]> = {}) {
  const onBuy = jest.fn();
  const onClose = jest.fn();
  render(<WeaponShop points={0} slotsFull={false} onBuy={onBuy} onClose={onClose} {...props} />);
  return { onBuy, onClose };
}

describe("loja de armas e equipamentos", () => {
  it("@spec:AC-136 mostra os cinco itens com nome, descrição e preço, e fecha com Fechar, Esc ou B", () => {
    const { onClose } = renderShop({ points: 30 });
    const shop = screen.getByRole("dialog", { name: "Loja" });
    const expected = [
      ["Picareta", "6"],
      ["Espada", "8"],
      ["Arco", "10"],
      ["Pistola", "14"],
      ["C4", "20"],
    ];
    for (const [name, price] of expected) {
      const card = within(shop).getByRole("listitem", { name });
      expect(within(card).getByRole("heading", { name })).toBeInTheDocument();
      expect(within(card).getByText(price)).toBeInTheDocument();
      expect(card.querySelector("p")?.textContent?.length).toBeGreaterThan(0);
    }

    fireEvent.click(screen.getByRole("button", { name: "Fechar" }));
    fireEvent.keyDown(window, { key: "Escape" });
    fireEvent.keyDown(window, { key: "b" });
    expect(onClose).toHaveBeenCalledTimes(3);
  });

  it("@spec:AC-137 com saldo o botão Comprar pede o item ao servidor", () => {
    const { onBuy } = renderShop({ points: 8 });
    const card = screen.getByRole("listitem", { name: "Picareta" });
    fireEvent.click(within(card).getByRole("button", { name: "Comprar" }));
    expect(onBuy).toHaveBeenCalledWith("picareta");
  });

  it("@spec:AC-138 sem saldo ou com a barra cheia o botão fica desabilitado e explica o motivo", () => {
    renderShop({ points: 5 });
    const card = screen.getByRole("listitem", { name: "Picareta" });
    expect(within(card).getByRole("button", { name: "Faltam 1 de matéria" })).toBeDisabled();
  });

  it("@spec:AC-138 com a barra cheia todos os itens mostram Barra cheia", () => {
    renderShop({ points: 99, slotsFull: true });
    const buttons = screen.getAllByRole("button", { name: "Barra cheia" });
    expect(buttons).toHaveLength(SHOP_ITEMS.length);
    buttons.forEach((button) => expect(button).toBeDisabled());
  });
});
