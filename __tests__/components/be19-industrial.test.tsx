import { render, screen } from "@testing-library/react";
import { IndustrialStatus } from "@/app/components/cave/ammo-status";

describe("material industrial na tela", () => {
  it("@spec:AC-217 a barra mostra '3 de material industrial'", () => {
    render(<IndustrialStatus industrial={3} />);
    expect(screen.getByLabelText("Material industrial")).toHaveTextContent("3 de material industrial");
  });
});
