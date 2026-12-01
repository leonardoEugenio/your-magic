import { renderHook } from "@testing-library/react";
import { usePlayerSounds } from "@/app/hooks/use-hurt-sound";
import { playLocalSound } from "@/app/lib/sound-player";
import { SOUND_CATALOG } from "@/app/lib/sound-catalog";

jest.mock("@/app/lib/sound-player", () => ({ playLocalSound: jest.fn() }));

const play = playLocalSound as jest.Mock;
const tocou = () => play.mock.calls.filter(([som]) => som === "troca-item").length;

beforeEach(() => play.mockClear());

describe("be34 — troca do item da mão", () => {
  it("@spec:AC-341 mudar o espaço selecionado toca troca-item no centro; primeira view e espaço igual não tocam", () => {
    expect(SOUND_CATALOG["troca-item"].profile.pan).toBe(0);
    const { rerender } = renderHook(({ slot }) => usePlayerSounds(0, 100, slot), { initialProps: { slot: 0 } });
    expect(tocou()).toBe(0);
    rerender({ slot: 0 });
    expect(tocou()).toBe(0);
    rerender({ slot: 2 });
    expect(tocou()).toBe(1);
    rerender({ slot: 0 });
    expect(tocou()).toBe(2);
  });
});
