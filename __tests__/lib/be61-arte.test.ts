/**
 * @jest-environment node
 */
import { readFileSync } from "node:fs";
import { inflateSync } from "node:zlib";
import baseAzul from "@/public/sprites/construcoes/base-azul.json";
import baseVermelho from "@/public/sprites/construcoes/base-vermelho.json";
import estacao from "@/public/sprites/efeitos/estacao-cura.json";

type Quadro = { x: number; y: number; w: number; h: number };
type Pixel = [number, number, number, number];

// Lê os pixels de um quadro. O kit de pixel art grava PNG RGBA de 8 bits, um IDAT só e sem filtro.
function pixels(arquivo: string, { x, y, w, h }: Quadro): Pixel[][] {
  const png = readFileSync(`public/sprites/${arquivo}.png`);
  const largura = png.readUInt32BE(16);
  const inicio = png.indexOf("IDAT");
  const dados = inflateSync(png.subarray(inicio + 4, inicio + 4 + png.readUInt32BE(inicio - 4)));
  return Array.from({ length: h }, (_, linha) =>
    Array.from({ length: w }, (_, coluna) => {
      const i = (y + linha) * (largura * 4 + 1) + 1 + (x + coluna) * 4;
      return [dados[i], dados[i + 1], dados[i + 2], dados[i + 3]];
    }),
  );
}

const verde = ([r, g, b, a]: Pixel) => a > 0 && g > r && g > b;
const branco = ([r, g, b, a]: Pixel) => r === 255 && g === 255 && b === 255 && a === 255;

describe("be61 — arte das construções da base", () => {
  it.each([
    ["vermelho", baseVermelho],
    ["azul", baseAzul],
  ])("@spec:AC-557 o time %s tem a textura do armazém quebrado, diferente do inteiro", (time, folha) => {
    const inteiro = folha.frames.armazem.frame;
    const quebrado = folha.frames["armazem-quebrado"].frame;
    expect(quebrado).toMatchObject({ w: 16, h: 16 });
    expect(folha.frames["armazem-quebrado"].anchor).toEqual({ x: 0, y: 0 });
    const desenho = pixels(`construcoes/base-${time}`, quebrado);
    expect(desenho.flat().some(([, , , a]) => a > 0)).toBe(true);
    expect(desenho).not.toEqual(pixels(`construcoes/base-${time}`, inteiro));
  });

  it("@spec:AC-562 pronta, a estação é um círculo verde com a cruz médica no meio, animado", () => {
    const nomes = ["estacao-cura-0", "estacao-cura-1", "estacao-cura-2", "estacao-cura-3"] as const;
    expect(estacao.animations["estacao-cura"]).toEqual(nomes);
    for (const nome of nomes) {
      expect(estacao.frames[nome].frame).toMatchObject({ w: 24, h: 24 });
      expect(estacao.frames[nome].anchor).toEqual({ x: 0.5, y: 0.5 });
      const desenho = pixels("efeitos/estacao-cura", estacao.frames[nome].frame);
      // a cruz branca: o centro e as pontas dos quatro braços
      for (const [x, y] of [[12, 12], [12, 6], [12, 17], [6, 12], [17, 12]]) expect(branco(desenho[y][x])).toBe(true);
      // o anel verde em volta, e os cantos do quadro vazios (é um círculo)
      for (const [x, y] of [[5, 5], [18, 5], [5, 18], [18, 18]]) expect(verde(desenho[y][x])).toBe(true);
      for (const [x, y] of [[0, 0], [23, 0], [0, 23], [23, 23]]) expect(desenho[y][x][3]).toBe(0);
    }
  });

  it("@spec:AC-562 antes do conserto a estação é outra peça, sem a cruz acesa", () => {
    const quadro = estacao.frames["estacao-quebrada"].frame;
    expect(quadro).toMatchObject({ w: 24, h: 24 });
    const desenho = pixels("efeitos/estacao-cura", quadro);
    expect(desenho.flat().some(([, , , a]) => a > 0)).toBe(true);
    expect(desenho.flat().some(branco)).toBe(false);
  });
});
