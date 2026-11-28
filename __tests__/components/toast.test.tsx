import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Toast } from "@/app/components/toast";

describe("toast do erro da API", () => {
  it("@spec:AC-069 mostra o erro e fecha ao clicar em Fechar", async () => {
    const onClose = jest.fn();
    render(<Toast title="Erro da API da IA" message="Gemini respondeu 400 INVALID_ARGUMENT: API key not valid" onClose={onClose} />);

    expect(screen.getByRole("alert", { name: "Erro da API da IA" })).toHaveTextContent(
      "Gemini respondeu 400 INVALID_ARGUMENT: API key not valid",
    );
    await userEvent.click(screen.getByRole("button", { name: "Fechar" }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("@spec:AC-069 some sozinho depois de cerca de 6 s", () => {
    jest.useFakeTimers();
    const onClose = jest.fn();
    render(<Toast title="Erro da API da IA" message="falhou" onClose={onClose} />);

    act(() => jest.advanceTimersByTime(5900));
    expect(onClose).not.toHaveBeenCalled();
    act(() => jest.advanceTimersByTime(200));
    expect(onClose).toHaveBeenCalledTimes(1);
    jest.useRealTimers();
  });
});
