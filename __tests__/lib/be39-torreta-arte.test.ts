import fs from "node:fs";
import path from "node:path";

// Arte da torreta (be39, skill pixel-art): a base por time, o cano que a tela gira e o ícone.

const sheet = (name: string) => JSON.parse(fs.readFileSync(path.join(process.cwd(), "public/sprites", `${name}.json`), "utf8"));

describe("arte da torreta (be39)", () => {
  it("@spec:AC-402 a base vem por time (16×16) e o cano é uma folha à parte, girando pelo centro", () => {
    for (const team of ["vermelho", "azul"]) {
      const { frames } = sheet(`construcoes/torreta-${team}`);
      expect(frames.torreta.frame).toMatchObject({ w: 16, h: 16 });
      expect(fs.existsSync(path.join(process.cwd(), `public/sprites/construcoes/torreta-${team}.png`))).toBe(true);
    }
    const { frames } = sheet("construcoes/torreta-cano");
    expect(frames.cano.frame).toMatchObject({ w: 16, h: 16 });
    expect(frames.cano.anchor).toEqual({ x: 0.5, y: 0.5 });
  });

  it("@spec:AC-403 a folha de itens tem o quadro torreta, diferente do espaço vazio", () => {
    const { frames } = sheet("itens/itens");
    expect(frames.torreta.frame).toMatchObject({ w: 16, h: 16 });
    expect(frames.torreta.frame).not.toEqual(frames["armadura-vazia"].frame);
  });
});
