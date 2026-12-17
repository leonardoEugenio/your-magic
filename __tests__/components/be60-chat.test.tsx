import { act, fireEvent, render, renderHook, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { CHAT_IDLE_MS, ChatBox } from "@/app/components/cave/chat-box";
import { DeathScreen } from "@/app/components/cave/death-screen";
import { useChatOpen, type ChatMessage } from "@/app/hooks/use-chat";
import { useInventory } from "@/app/hooks/use-inventory";

// be60: o chat na tela.

function Game({ blocked = false, messages = [], onSend = jest.fn() }: { blocked?: boolean; messages?: ChatMessage[]; onSend?: jest.Mock }) {
  const chat = useChatOpen(blocked);
  const inventory = useInventory(false);
  return (
    <>
      <output aria-label="estado">{`${chat.open ? "chat" : "jogo"} ${inventory.open ? "mochila" : ""}`}</output>
      <ChatBox messages={messages} open={chat.open} team="azul" onSend={onSend} onClose={chat.close} />
    </>
  );
}

const field = () => screen.queryByRole("textbox", { name: "Mensagem do chat" });
const message = (id: number, text: string): ChatMessage => ({ id, from: "merlin", team: "azul", channel: "todos", text });

describe("be60 chat", () => {
  it("@spec:AC-550 Enter abre, Enter envia e fecha; Esc e texto vazio não enviam", async () => {
    const user = userEvent.setup();
    const onSend = jest.fn();
    render(<Game onSend={onSend} />);
    expect(field()).toBeNull();

    await user.keyboard("{Enter}");
    expect(field()).toHaveFocus();
    expect(screen.getByRole("region", { name: "Chat" })).toHaveClass("bottom-2", "right-2");
    await user.keyboard("vamos{Enter}");
    expect(onSend).toHaveBeenCalledWith("todos", "vamos");
    expect(field()).toBeNull();

    await user.keyboard("{Enter}   {Enter}");
    await user.keyboard("{Enter}rascunho{Escape}");
    expect(onSend).toHaveBeenCalledTimes(1);
    expect(field()).toBeNull();
  });

  it("@spec:AC-550 com outra janela aberta o Enter não abre o chat", async () => {
    render(<Game blocked />);
    await userEvent.setup().keyboard("{Enter}");
    expect(field()).toBeNull();
  });

  it("@spec:AC-551 Tab troca entre todos e equipe sem abrir a mochila, e o modo fica lembrado", async () => {
    const user = userEvent.setup();
    const onSend = jest.fn();
    render(<Game onSend={onSend} />);
    await user.keyboard("{Enter}");
    const mode = () => screen.getByRole("region", { name: "Chat" }).querySelector("[data-chat-channel]");
    expect(mode()).toHaveTextContent("Todos");

    await user.keyboard("{Tab}");
    expect(mode()).toHaveTextContent("Equipe");
    expect(screen.getByLabelText("estado")).toHaveTextContent(/^chat$/);
    await user.keyboard("{Tab}");
    expect(mode()).toHaveTextContent("Todos");

    await user.keyboard("{Tab}aqui{Enter}{Enter}");
    expect(onSend).toHaveBeenCalledWith("equipe", "aqui");
    expect(mode()).toHaveTextContent("Equipe");
  });

  it("@spec:AC-554 some sem mensagens ou depois de 60 s, e volta com uma nova", () => {
    jest.useFakeTimers();
    const box = (messages: ChatMessage[]) => <ChatBox messages={messages} open={false} team="azul" onSend={jest.fn()} onClose={jest.fn()} />;
    const { rerender } = render(box([]));
    const chat = () => screen.queryByRole("region", { name: "Chat" });
    expect(chat()).toBeNull();

    rerender(box([message(1, "oi")]));
    expect(chat()).toHaveTextContent("merlin: oi");
    expect(CHAT_IDLE_MS).toBe(60_000);
    act(() => jest.advanceTimersByTime(CHAT_IDLE_MS - 1));
    expect(chat()).not.toBeNull();
    act(() => jest.advanceTimersByTime(1));
    expect(chat()).toBeNull();

    rerender(box([message(1, "oi"), message(2, "voltei")]));
    expect(chat()).toHaveTextContent("merlin: voltei");
    jest.useRealTimers();
  });

  it("@spec:AC-556 na lápide o Enter e o espaço do chat não renascem", () => {
    const onRespawn = jest.fn();
    const chat = renderHook(() => useChatOpen(false));
    render(
      <>
        <DeathScreen death={{ weapon: "Espada", killer: "morgana", remainingMs: 0 } as never} onRespawn={onRespawn} />
        <input aria-label="campo" />
      </>,
    );
    fireEvent.keyDown(window, { key: "Enter" });
    fireEvent.keyDown(screen.getByLabelText("campo"), { key: " " });
    expect(onRespawn).not.toHaveBeenCalled();
    expect(chat.result.current.open).toBe(true);
    fireEvent.keyDown(window, { key: " " });
    expect(onRespawn).toHaveBeenCalledTimes(1);
  });
});
