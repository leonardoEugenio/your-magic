import { createLobby, lobbyView } from "@/app/game/lobby";
import { parseClientMessage } from "@/app/lib/room-messages";

const host = { id: "h1", username: "merlin" };
const createRoom = (extra: object) => JSON.stringify({ type: "createRoom", username: "merlin", name: "", isPrivate: false, ...extra });

describe("be42 — a sala guarda a meta de bandeiras", () => {
  it("@spec:AC-421 a meta escolhida fica na sala e aparece no lobby de todos os jogadores", () => {
    const result = createLobby("ABCDE", host, { name: "", isPrivate: false, capturesToWin: 5 });
    if (!result.ok) throw new Error(result.error);
    result.value.players.set("p2", { id: "p2", username: "morgana", team: "azul" });

    expect(lobbyView(result.value, "h1").capturesToWin).toBe(5);
    expect(lobbyView(result.value, "p2").capturesToWin).toBe(5);
  });

  it("@spec:AC-421 sem meta no pedido a sala fica com 3", () => {
    const message = parseClientMessage(createRoom({}));
    expect(message).toMatchObject({ type: "createRoom" });
    const result = createLobby("ABCDE", host, { name: "", isPrivate: false, ...(message?.type === "createRoom" && { capturesToWin: message.capturesToWin }) });
    expect(result.ok && result.value.capturesToWin).toBe(3);
  });

  it("@spec:AC-421 só 1, 3 ou 5 bandeiras passam; outro número é mensagem inválida", () => {
    expect(parseClientMessage(createRoom({ capturesToWin: 1 }))).toMatchObject({ capturesToWin: 1 });
    expect(parseClientMessage(createRoom({ capturesToWin: 5 }))).toMatchObject({ capturesToWin: 5 });
    expect(parseClientMessage(createRoom({ capturesToWin: 2 }))).toBeNull();
    expect(parseClientMessage(createRoom({ capturesToWin: 0 }))).toBeNull();
    expect(parseClientMessage(createRoom({ capturesToWin: "3" }))).toBeNull();
  });
});
