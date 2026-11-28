import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { WeaponForge } from "@/app/components/cave/weapon-forge";
import type { SlotView } from "@/app/types/weapon";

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

  it("@spec:AC-045 @spec:AC-083 @spec:AC-108 enquanto a IA trabalha o campo vira a barra Criando e, depois, volta vazio", async () => {
    const onForge = jest.fn();
    const { rerender } = render(<WeaponForge forging={false} error={null} onForge={onForge} />);
    await userEvent.type(screen.getByLabelText("Descreva sua arma"), "arco de gelo");
    await userEvent.click(screen.getByRole("button", { name: "Criar arma" }));

    rerender(<WeaponForge forging error={null} onForge={onForge} />);

    expect(screen.getByRole("progressbar", { name: "Criando “arco de gelo”…" })).toHaveTextContent("Criando “arco de gelo”…");
    expect(screen.queryByLabelText("Descreva sua arma")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Criar arma" })).not.toBeInTheDocument();

    rerender(<WeaponForge forging={false} error={null} onForge={onForge} />);
    expect(screen.getByLabelText("Descreva sua arma")).toHaveValue("");
  });

  it("@spec:AC-108 se a IA falhar, o pedido volta ao campo", async () => {
    const onForge = jest.fn();
    const { rerender } = render(<WeaponForge forging={false} error={null} onForge={onForge} />);
    await userEvent.type(screen.getByLabelText("Descreva sua arma"), "arco de gelo{Enter}");
    expect(screen.getByLabelText("Descreva sua arma")).toHaveValue("");

    rerender(<WeaponForge forging error={null} onForge={onForge} />);
    rerender(<WeaponForge forging={false} error="Não foi possível criar a arma. Tente de novo." onForge={onForge} />);
    expect(screen.getByLabelText("Descreva sua arma")).toHaveValue("arco de gelo");
  });

  it("@spec:AC-046 mostra o erro da forja", () => {
    render(<WeaponForge forging={false} error="Não foi possível criar a arma. Tente de novo." onForge={jest.fn()} />);
    expect(screen.getByRole("alert")).toHaveTextContent("Não foi possível criar a arma. Tente de novo.");
  });

  it("@spec:AC-104 @spec:AC-107 carregando só a barra aparece; a área de mensagem tem tamanho fixo", () => {
    const { rerender } = render(<WeaponForge forging error="erro antigo" onForge={jest.fn()} />);
    expect(screen.getByRole("progressbar")).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.getByTestId("forge-message")).toBeEmptyDOMElement();
    const fixedClass = screen.getByTestId("forge-message").className;

    rerender(<WeaponForge forging={false} error="Não foi possível criar a arma. Tente de novo." onForge={jest.fn()} />);
    expect(screen.getByTestId("forge-message").className).toBe(fixedClass);
    expect(screen.getByTestId("forge-message")).toContainElement(screen.getByRole("alert"));
  });

  it("@spec:AC-107 com arma em construção, só a barra dela aparece", () => {
    const pending: SlotView = {
      name: "Lança",
      weaponType: "corpo_a_corpo",
      description: "",
      price: 3,
      progress: 1,
      status: "construindo",
      ammo: null,
      ammoCapacity: null,
      ammoCost: null,
    };
    render(<WeaponForge forging={false} error={null} success="Lança criada — custa 3 pontos de matéria" pending={pending} onForge={jest.fn()} />);
    expect(screen.getByRole("progressbar", { name: "Lança 1/3" })).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.getByTestId("forge-message")).toBeEmptyDOMElement();
  });

  it("@spec:AC-105 sucesso mostra a mensagem com o custo, em verde", () => {
    render(<WeaponForge forging={false} error={null} success="Espada criada — custa 3 pontos de matéria" onForge={jest.fn()} />);
    const message = screen.getByRole("status");
    expect(message).toHaveTextContent("Espada criada — custa 3 pontos de matéria");
    expect(message).toHaveClass("text-green-500");
  });

  it("@spec:AC-106 o botão tem aparências distintas por cima, pressionado e desativado", () => {
    render(<WeaponForge forging={false} error={null} onForge={jest.fn()} />);
    expect(screen.getByRole("button", { name: "Criar arma" })).toHaveClass(
      "hover:bg-purple-500",
      "active:translate-y-px",
      "active:bg-purple-900",
      "disabled:cursor-not-allowed",
      "disabled:opacity-50",
    );
  });

  it("@spec:AC-045 Enter cria a arma", async () => {
    const onForge = jest.fn();
    render(<WeaponForge forging={false} error={null} onForge={onForge} />);
    await userEvent.type(screen.getByLabelText("Descreva sua arma"), "arco de gelo{Enter}");
    expect(onForge).toHaveBeenCalledWith("arco de gelo");
  });
});
