import { render, screen } from "@testing-library/react";
import { WeaponForge } from "@/app/components/cave/weapon-forge";
import type { SlotView } from "@/app/types/weapon";

const LANCE: SlotView = {
  name: "Lança",
  weaponType: "corpo_a_corpo",
  description: "Longa.",
  price: 3,
  progress: 1,
  status: "construindo",
  ammo: null,
  ammoCapacity: null,
  ammoCost: null,
};

describe("forja com arma em construção", () => {
  it("@spec:AC-084 mostra o nome e o progresso da arma no lugar do campo, e o campo volta quando ela fica pronta", () => {
    const { rerender } = render(<WeaponForge forging={false} error={null} onForge={jest.fn()} pending={LANCE} />);

    const bar = screen.getByRole("progressbar", { name: "Lança 1/3" });
    expect(bar).toHaveAttribute("aria-valuenow", "1");
    expect(bar).toHaveAttribute("aria-valuemax", "3");
    expect(screen.queryByLabelText("Descreva sua arma")).not.toBeInTheDocument();

    rerender(<WeaponForge forging={false} error={null} onForge={jest.fn()} pending={{ ...LANCE, progress: 2 }} />);
    expect(screen.getByRole("progressbar", { name: "Lança 2/3" })).toBeInTheDocument();

    rerender(<WeaponForge forging={false} error={null} onForge={jest.fn()} pending={null} />);
    expect(screen.getByLabelText("Descreva sua arma")).toBeInTheDocument();
  });
});
