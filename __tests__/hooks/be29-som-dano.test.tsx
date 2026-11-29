import { renderHook } from "@testing-library/react";
import { usePlayerSounds } from "@/app/hooks/use-hurt-sound";
import { playLocalSound } from "@/app/lib/sound-player";
import { SOUND_CATALOG } from "@/app/lib/sound-catalog";

jest.mock("@/app/lib/sound-player", () => ({ playLocalSound: jest.fn() }));

const play = playLocalSound as jest.Mock;
const tocou = (key: string) => play.mock.calls.filter(([som]) => som === key).length;

beforeEach(() => play.mockClear());

describe("be29 — sons das ações direto no jogador", () => {
  it("@spec:AC-293 o contador de acertos subindo toca acerto-jogador, no centro; primeira view e contador igual não tocam", () => {
    expect(SOUND_CATALOG["acerto-jogador"].profile.pan).toBe(0);
    const { rerender } = renderHook(({ hits }) => usePlayerSounds(hits, 100), { initialProps: { hits: 2 } });
    expect(tocou("acerto-jogador")).toBe(0);
    rerender({ hits: 2 });
    expect(tocou("acerto-jogador")).toBe(0);
    rerender({ hits: 3 });
    expect(tocou("acerto-jogador")).toBe(1);
  });

  it("@spec:AC-294 a vida caindo toca dano-recebido, no centro; primeira view, vida igual e renascer não tocam", () => {
    expect(SOUND_CATALOG["dano-recebido"].profile.pan).toBe(0);
    const { rerender } = renderHook(({ health }) => usePlayerSounds(0, health), { initialProps: { health: 100 } });
    expect(tocou("dano-recebido")).toBe(0);
    rerender({ health: 100 });
    expect(tocou("dano-recebido")).toBe(0);
    rerender({ health: 80 });
    expect(tocou("dano-recebido")).toBe(1);
    rerender({ health: 100 }); // renasceu
    expect(tocou("dano-recebido")).toBe(1);
    rerender({ health: 60 });
    expect(tocou("dano-recebido")).toBe(2);
  });
});
