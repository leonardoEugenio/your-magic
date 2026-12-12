import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { CreateRoomCard } from "@/app/components/menu/create-room-card";

describe("be42 — escolher as bandeiras ao criar a sala", () => {
  it("@spec:AC-420 o cartão oferece 1, 3 e 5 bandeiras, com 3 já marcado", () => {
    render(<CreateRoomCard name="merlin" disabled={false} onCreate={jest.fn()} />);
    const group = screen.getByRole("radiogroup", { name: "Bandeiras para vencer" });
    const options = Array.from(group.querySelectorAll('[role="radio"]'));
    expect(options.map((option) => option.textContent)).toEqual(["1", "3", "5"]);
    expect(screen.getByRole("radio", { name: "3" })).toHaveAttribute("aria-checked", "true");
    expect(screen.getByRole("radio", { name: "1" })).toHaveAttribute("aria-checked", "false");
  });

  it("@spec:AC-420 escolher outra opção e criar leva o número escolhido", async () => {
    const onCreate = jest.fn();
    render(<CreateRoomCard name="merlin" disabled={false} onCreate={onCreate} />);
    await userEvent.click(screen.getByRole("radio", { name: "5" }));
    expect(screen.getByRole("radio", { name: "5" })).toHaveAttribute("aria-checked", "true");
    await userEvent.click(screen.getByRole("button", { name: "Criar" }));
    expect(onCreate).toHaveBeenCalledWith("", false, undefined, 5, { mode: "completo", loseMaterials: true });
  });
});
