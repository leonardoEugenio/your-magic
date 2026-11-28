import { chooseTeam, createRoom, joinRoom, leaveRoom, MAX_PLAYERS_PER_TEAM, roomSnapshot } from "@/app/game/room";

function fillTeam(room: ReturnType<typeof createRoom>, team: "vermelho" | "azul") {
  for (let i = 0; i < MAX_PLAYERS_PER_TEAM; i++) {
    joinRoom(room, `${team}_${i}`, `${team}-${i}`);
    chooseTeam(room, `${team}-${i}`, team);
  }
}

describe("regras da sala", () => {
  it("@spec:AC-001 username válido entra na sala sem time", () => {
    const room = createRoom();
    const result = joinRoom(room, "merlin", "p1");
    expect(result).toEqual({ ok: true, value: { id: "p1", username: "merlin", team: null } });
    expect(roomSnapshot(room).players).toEqual([{ id: "p1", username: "merlin", team: null }]);
  });

  it.each(["ab", "a".repeat(17), "mer lin", "merlin!", ""])(
    "@spec:AC-002 username inválido é recusado (%p)",
    (username) => {
      const room = createRoom();
      expect(joinRoom(room, username, "p1")).toEqual({ ok: false, error: "USERNAME_INVALIDO" });
      expect(roomSnapshot(room).players).toHaveLength(0);
    },
  );

  it("@spec:AC-003 username repetido é recusado sem diferenciar maiúsculas", () => {
    const room = createRoom();
    joinRoom(room, "merlin", "p1");
    expect(joinRoom(room, "Merlin", "p2")).toEqual({ ok: false, error: "USERNAME_EM_USO" });
    expect(roomSnapshot(room).players).toHaveLength(1);
  });

  it("@spec:AC-004 jogador escolhe o time Vermelho", () => {
    const room = createRoom();
    joinRoom(room, "merlin", "p1");
    expect(chooseTeam(room, "p1", "vermelho")).toEqual({
      ok: true,
      value: { id: "p1", username: "merlin", team: "vermelho" },
    });
    expect(roomSnapshot(room).players[0].team).toBe("vermelho");
  });

  it("@spec:AC-005 time cheio não aceita mais jogadores", () => {
    const room = createRoom();
    fillTeam(room, "azul");
    joinRoom(room, "morgana", "p6");
    chooseTeam(room, "p6", "vermelho");
    expect(chooseTeam(room, "p6", "azul")).toEqual({ ok: false, error: "TIME_CHEIO" });
    expect(roomSnapshot(room).players.find((p) => p.id === "p6")?.team).toBe("vermelho");
  });

  it("@spec:AC-006 jogador troca do Vermelho para o Azul", () => {
    const room = createRoom();
    joinRoom(room, "merlin", "p1");
    chooseTeam(room, "p1", "vermelho");
    chooseTeam(room, "p1", "azul");
    expect(roomSnapshot(room).players).toEqual([{ id: "p1", username: "merlin", team: "azul" }]);
  });

  it("@spec:AC-008 jogador que sai libera a vaga e o username", () => {
    const room = createRoom();
    fillTeam(room, "azul");
    leaveRoom(room, "azul-0");
    expect(roomSnapshot(room).players).toHaveLength(MAX_PLAYERS_PER_TEAM - 1);
    joinRoom(room, "azul_0", "novo");
    expect(chooseTeam(room, "novo", "azul")).toMatchObject({ ok: true });
  });

  it("recusa escolher time para jogador que não está na sala", () => {
    expect(chooseTeam(createRoom(), "fantasma", "azul")).toEqual({ ok: false, error: "JOGADOR_INEXISTENTE" });
  });
});
