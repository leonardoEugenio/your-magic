import { DUMMY_BLINK_MS, DUMMY_RED, DUMMY_SHAKE_MS, dummyFrame, dummyTint } from "@/app/lib/dummy-art";
import { SHEETS } from "@/app/lib/sprites";

describe("be47 — arte do espantalho", () => {
  it("@spec:AC-478 morto, o espantalho pisca vermelho a cada 150 ms; vivo, cor normal", () => {
    expect(DUMMY_BLINK_MS).toBe(150);
    expect(dummyTint(true, 0)).toBe(DUMMY_RED);
    expect(dummyTint(true, 149)).toBe(DUMMY_RED);
    expect(dummyTint(true, 150)).toBe(0xffffff);
    expect(dummyTint(true, 300)).toBe(DUMMY_RED);
    expect(dummyTint(false, 0)).toBe(0xffffff);
  });

  it("@spec:AC-479 a tela usa a folha do espantalho: parado e, logo depois do golpe, balançando", () => {
    expect(SHEETS.espantalho.url).toBe("/sprites/personagens/espantalho.png");
    for (const name of ["espantalho", "espantalho-balanca-esq", "espantalho-balanca-dir"]) {
      expect(SHEETS.espantalho.frames[name]).toMatchObject({ w: 16, h: 24, ax: 0.5, ay: 1 });
    }
    expect(DUMMY_SHAKE_MS).toBe(250);
    expect(dummyFrame(-Infinity)).toBe("espantalho");
    expect(dummyFrame(Infinity)).toBe("espantalho");
    expect(dummyFrame(0)).toBe("espantalho-balanca-esq");
    expect(dummyFrame(100)).toBe("espantalho-balanca-dir");
    expect(dummyFrame(200)).toBe("espantalho");
    expect(dummyFrame(250)).toBe("espantalho");
  });
});
