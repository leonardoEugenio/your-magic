import { render, screen } from "@testing-library/react";
import { AmmoStatus } from "@/app/components/cave/ammo-status";
import { WeaponBar } from "@/app/components/cave/weapon-bar";
import type { PlayerView } from "@/app/types/cave";
import type { SlotView } from "@/app/types/weapon";

const BOW: SlotView = {
  name: "Arco",
  weaponType: "projetil",
  description: "",
  price: 6,
  progress: 6,
  status: "pronta",
  ammo: 5,
  ammoCapacity: 6,
  ammoCost: 3,
};

describe("munição na tela", () => {
  it("@spec:AC-078 o espaço da arma de distância mostra tiros/capacidade", () => {
    const slotDetails = [null, BOW, ...Array<null>(7).fill(null)];
    const view = { slots: slotDetails.map((s) => s?.name ?? null), slotDetails, selectedSlot: 1 } as unknown as PlayerView;
    const { container } = render(<WeaponBar view={view} />);
    expect(container.querySelector('[data-slot="2"] [data-ammo]')).toHaveTextContent("5/6");
    render(<AmmoStatus slot={BOW} />);
    expect(screen.getByLabelText("Munição")).toHaveTextContent("Munição 5/6");
  });

  it("@spec:AC-079 sem munição avisa como recarregar e quanto custa", () => {
    render(<AmmoStatus slot={{ ...BOW, ammo: 0 }} />);
    expect(screen.getByRole("alert")).toHaveTextContent("Sem munição — aperte R (3 pontos de matéria)");
  });

  it("@spec:AC-077 soco e corpo a corpo não mostram munição", () => {
    const { container } = render(<AmmoStatus slot={{ ...BOW, weaponType: "corpo_a_corpo", ammo: null, ammoCapacity: null, ammoCost: null }} />);
    expect(container).toBeEmptyDOMElement();
  });
});
