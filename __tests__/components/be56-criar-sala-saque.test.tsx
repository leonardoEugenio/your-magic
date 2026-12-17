import { act, render, renderHook, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { CreateRoomCard } from "@/app/components/menu/create-room-card";
import { LobbyScreen } from "@/app/components/menu/lobby-screen";
import { createLobby, lobbyView } from "@/app/game/lobby";
import { useLobby } from "@/app/hooks/use-lobby";
import type { LootRule } from "@/app/types/loot";

// be56: quem cria a sala escolhe o que se perde ao morrer, e o lobby mostra a regra.

function renderCard() {
  const onCreate = jest.fn();
  render(<CreateRoomCard name="merlin" disabled={false} onCreate={onCreate} />);
  return onCreate;
}

const mode = (name: string) => screen.getByRole("radio", { name });
const materials = () => screen.queryByRole("checkbox", { name: "Perder materiais" });
const percentField = () => screen.queryByRole("spinbutton", { name: "% dos itens perdidos" });
const create = () => screen.getByRole("button", { name: "Criar" });
const help = (label: string) => screen.getByRole("button", { name: `Ajuda: ${label}` });

function renderLobby(lootRule: LootRule, you: string) {
  const created = createLobby("ABCDE", { id: "h1", username: "merlin" }, { name: "", isPrivate: false, lootRule });
  if (!created.ok) throw new Error(created.error);
  return render(<LobbyScreen lobby={lobbyView(created.value, you)} error={null} onTeam={jest.fn()} onStart={jest.fn()} onLeave={jest.fn()} />);
}

describe("be56 — escolher a regra de saque ao criar a sala", () => {
  it("@spec:AC-525 há os três modos, com Saque completo e Perder materiais já marcados", () => {
    renderCard();
    const group = screen.getByRole("radiogroup", { name: "Perda ao morrer" });
    const options = Array.from(group.querySelectorAll('[role="radio"]'));
    expect(options.map((option) => option.textContent)).toEqual(["Saque completo", "Saque parcial", "Sem saque"]);
    expect(mode("Saque completo")).toHaveAttribute("aria-checked", "true");
    expect(materials()).toBeChecked();
  });

  it("@spec:AC-525 criar sem mexer em nada usa Saque completo com perda de materiais", async () => {
    const onCreate = renderCard();
    await userEvent.click(create());
    expect(onCreate).toHaveBeenCalledWith("", false, undefined, 3, { mode: "completo", loseMaterials: true });
  });

  it("@spec:AC-525 desmarcar Perder materiais vai junto na criação", async () => {
    const onCreate = renderCard();
    await userEvent.click(screen.getByRole("checkbox", { name: "Perder materiais" }));
    await userEvent.click(create());
    expect(onCreate).toHaveBeenCalledWith("", false, undefined, 3, { mode: "completo", loseMaterials: false });
  });

  it("@spec:AC-526 Saque parcial mostra a porcentagem já com 50; nos outros modos ela não aparece", async () => {
    const onCreate = renderCard();
    expect(percentField()).not.toBeInTheDocument();
    await userEvent.click(mode("Saque parcial"));
    expect(percentField()).toHaveValue(50);
    await userEvent.click(create());
    expect(onCreate).toHaveBeenCalledWith("", false, undefined, 3, { mode: "parcial", percent: 50, loseMaterials: true });
    await userEvent.click(mode("Sem saque"));
    expect(percentField()).not.toBeInTheDocument();
    await userEvent.click(mode("Saque completo"));
    expect(percentField()).not.toBeInTheDocument();
  });

  it("@spec:AC-526 o campo fica na linha do Saque parcial, seguido do %", async () => {
    renderCard();
    await userEvent.click(mode("Saque parcial"));
    const row = mode("Saque parcial").parentElement!;
    expect(row).toContainElement(percentField());
    expect(percentField()!.parentElement).toHaveTextContent("%");
  });

  it.each(["", "0", "101", "2.5"])("@spec:AC-526 com a porcentagem %p o botão Criar fica desligado", async (typed) => {
    renderCard();
    await userEvent.click(mode("Saque parcial"));
    await userEvent.clear(percentField()!);
    if (typed) await userEvent.type(percentField()!, typed);
    expect(create()).toBeDisabled();
  });

  it.each([1, 100])("@spec:AC-526 a porcentagem %p vale e vai na criação", async (percent) => {
    const onCreate = renderCard();
    await userEvent.click(mode("Saque parcial"));
    await userEvent.clear(percentField()!);
    await userEvent.type(percentField()!, String(percent));
    await userEvent.click(create());
    expect(onCreate).toHaveBeenCalledWith("", false, undefined, 3, { mode: "parcial", percent, loseMaterials: true });
  });

  it("@spec:AC-526 porcentagem inválida não trava os outros modos", async () => {
    renderCard();
    await userEvent.click(mode("Saque parcial"));
    await userEvent.clear(percentField()!);
    await userEvent.click(mode("Saque completo"));
    expect(create()).toBeEnabled();
  });

  it("@spec:AC-527 Sem saque esconde a caixa de materiais", async () => {
    const onCreate = renderCard();
    await userEvent.click(mode("Sem saque"));
    expect(materials()).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Ajuda: Perder materiais" })).not.toBeInTheDocument();
    await userEvent.click(create());
    expect(onCreate).toHaveBeenCalledWith("", false, undefined, 3, { mode: "sem-saque" });
  });

  it.each([
    ["Saque completo", /todos os seus itens/],
    ["Saque parcial", /porcentagem dos seus itens, sorteados/],
    ["Sem saque", /renasce com tudo/],
    ["Perder materiais", /materiais e o material industrial.*Saque completo você perde metade.*Saque parcial, a mesma porcentagem/],
  ])("@spec:AC-528 o ? de %s abre o tooltip no mouse, no foco e no toque", async (label, text) => {
    renderCard();
    expect(screen.queryByRole("tooltip")).not.toBeInTheDocument();

    await userEvent.hover(help(label));
    expect(screen.getByRole("tooltip")).toHaveTextContent(text);
    await userEvent.unhover(help(label));
    expect(screen.queryByRole("tooltip")).not.toBeInTheDocument();

    act(() => help(label).focus());
    expect(help(label)).toHaveAccessibleDescription(text);
    act(() => help(label).blur());
    expect(screen.queryByRole("tooltip")).not.toBeInTheDocument();

    await userEvent.pointer({ keys: "[TouchA]", target: help(label) });
    expect(screen.getByRole("tooltip")).toHaveTextContent(text);
  });
});

describe("be56 — a regra no lobby", () => {
  it.each([
    [{ mode: "completo", loseMaterials: true }, "Saque completo: todos os itens · perde materiais"],
    [{ mode: "parcial", percent: 30, loseMaterials: true }, "Saque parcial: 30% dos itens · perde materiais"],
    [{ mode: "parcial", percent: 70, loseMaterials: false }, "Saque parcial: 70% dos itens · materiais ficam"],
    [{ mode: "sem-saque" }, "Sem saque: renasce com tudo"],
  ] satisfies [LootRule, string][])("@spec:AC-529 anfitrião e convidado veem a regra %j em uma linha", (rule, line) => {
    for (const you of ["h1", "convidado"]) {
      const { unmount } = renderLobby(rule, you);
      expect(screen.getByText(line)).toBeInTheDocument();
      unmount();
    }
  });

  it("@spec:AC-529 a linha do lobby tem o tooltip da regra", async () => {
    renderLobby({ mode: "parcial", percent: 30, loseMaterials: false }, "h1");
    await userEvent.hover(help("Regra de saque"));
    expect(screen.getByRole("tooltip")).toHaveTextContent(/porcentagem dos seus itens.*ficam com você/);
  });

  it("@spec:AC-529 o pedido de criar a sala leva a regra escolhida ao servidor", () => {
    const send = jest.fn();
    const { result } = renderHook(() => useLobby(send));
    const lootRule: LootRule = { mode: "parcial", percent: 30, loseMaterials: true };
    result.current.createRoom("merlin", "", false, undefined, 3, lootRule);
    expect(send).toHaveBeenCalledWith({ type: "createRoom", username: "merlin", name: "", isPrivate: false, password: undefined, capturesToWin: 3, lootRule });
  });
});
