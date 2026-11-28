import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { WeaponForge } from "@/app/components/cave/weapon-forge";

describe("forja", () => {
  it("@spec:AC-045 com o campo vazio o botão fica desativado; com prompt, envia", async () => {
    const onForge = jest.fn();
    render(<WeaponForge forging={false} error={null} onForge={onForge} />);
    const button = screen.getByRole("button", { name: "Criar arma" });
    expect(button).toBeDisabled();

    await userEvent.type(screen.getByLabelText("Descreva sua arma"), "  espada de fogo ");
    expect(button).toBeEnabled();
    await userEvent.click(button);
    expect(onForge).toHaveBeenCalledWith("espada de fogo");
  });

  it("@spec:AC-045 @spec:AC-083 enquanto a IA trabalha o campo vira a barra Criando e não dá para pedir outra", async () => {
    const onForge = jest.fn();
    const { rerender } = render(<WeaponForge forging={false} error={null} onForge={onForge} />);
    await userEvent.type(screen.getByLabelText("Descreva sua arma"), "arco de gelo");

    rerender(<WeaponForge forging error={null} onForge={onForge} />);

    expect(screen.getByRole("progressbar", { name: "Criando “arco de gelo”…" })).toHaveTextContent("Criando “arco de gelo”…");
    expect(screen.queryByLabelText("Descreva sua arma")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Criar arma" })).not.toBeInTheDocument();

    rerender(<WeaponForge forging={false} error={null} onForge={onForge} />);
    expect(screen.getByLabelText("Descreva sua arma")).toHaveValue("arco de gelo");
  });

  it("@spec:AC-046 mostra o erro da forja", () => {
    render(<WeaponForge forging={false} error="Não foi possível criar a arma. Tente de novo." onForge={jest.fn()} />);
    expect(screen.getByRole("alert")).toHaveTextContent("Não foi possível criar a arma. Tente de novo.");
  });

  it("@spec:AC-045 Enter cria a arma", async () => {
    const onForge = jest.fn();
    render(<WeaponForge forging={false} error={null} onForge={onForge} />);
    await userEvent.type(screen.getByLabelText("Descreva sua arma"), "arco de gelo{Enter}");
    expect(onForge).toHaveBeenCalledWith("arco de gelo");
  });
});
