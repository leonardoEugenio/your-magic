import { SHEETS } from "@/app/lib/sprites";

// be44: as folhas de pixel art do HUD novo (skill pixel-art, arte/hud/interface.mjs).
describe("be44 — folhas de pixel art do HUD", () => {
  test("@spec:AC-433 a folha do placar tem a placa inteira, os dígitos de 0 a 9 de cada time e o +1 da comemoração", () => {
    const frames = Object.keys(SHEETS.hudPlacar.frames);
    expect(SHEETS.hudPlacar.frames.placa).toMatchObject({ w: 176, h: 64 });
    expect(frames).toEqual(expect.arrayContaining(["mais", "digito-1", "estrela"]));
    for (let n = 0; n <= 9; n++) expect(frames).toEqual(expect.arrayContaining([`digito-vermelho-${n}`, `digito-azul-${n}`]));
    expect(SHEETS.hudPlacar.url).toBe("/sprites/hud/placar.png");
  });

  test("@spec:AC-439 a folha do balão tem o pergaminho em 3 partes, o rabo e a tecla", () => {
    expect(Object.keys(SHEETS.hudBalao.frames)).toEqual(expect.arrayContaining(["balao-esq", "balao-meio", "balao-dir", "balao-rabo", "tecla"]));
  });

  test("@spec:AC-441 a roda de construção, as casas das peças e o botão do meio têm arte", () => {
    expect(SHEETS.hudRoda.frames.roda).toMatchObject({ w: 120, h: 120 });
    expect(Object.keys(SHEETS.hudConstrucao.frames)).toEqual(expect.arrayContaining(["slot", "slot-ativo", "centro"]));
    expect(Object.keys(SHEETS.hudTopo.frames)).toEqual(expect.arrayContaining(["menu", "fechar"]));
  });
});
