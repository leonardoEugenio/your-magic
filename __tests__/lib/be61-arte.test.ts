/**
 * @jest-environment node
 */
import { readFileSync } from "node:fs";
import { inflateSync } from "node:zlib";
import baseAzul from "@/public/sprites/construcoes/base-azul.json";
import baseVermelho from "@/public/sprites/construcoes/base-vermelho.json";
import area from "@/public/sprites/efeitos/area-cura.json";
import estacao from "@/public/sprites/efeitos/estacao-cura.json";
import tiles from "@/public/sprites/tiles/caverna.json";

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
const vermelho = ([r, g, b, a]: Pixel) => a === 255 && r > 150 && g < 100 && b < 100;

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

  it("@spec:AC-562 pronta, a estação é o balcão com o pano de cruz vermelha e as poções, animado", () => {
    const nomes = ["estacao-cura-0", "estacao-cura-1", "estacao-cura-2", "estacao-cura-3"] as const;
    expect(estacao.animations["estacao-cura"]).toEqual(nomes);
    for (const nome of nomes) {
      expect(estacao.frames[nome].frame).toMatchObject({ w: 24, h: 24 });
      expect(estacao.frames[nome].anchor).toEqual({ x: 0.5, y: 0.5 });
      const desenho = pixels("efeitos/estacao-cura", estacao.frames[nome].frame);
      // a cruz vermelha no pano e três frascos com líquido verde em cima do tampo
      for (const [x, y] of [[11, 15], [9, 16], [14, 16]]) expect(vermelho(desenho[y][x])).toBe(true);
      for (const x of [5, 12, 19]) expect(verde(desenho[8][x])).toBe(true);
    }
  });

  it("@spec:AC-562 antes do conserto é o balcão rachado, sem as poções", () => {
    const quadro = estacao.frames["estacao-quebrada"].frame;
    expect(quadro).toMatchObject({ w: 24, h: 24 });
    const desenho = pixels("efeitos/estacao-cura", quadro);
    expect(desenho.flat().some(([, , , a]) => a > 0)).toBe(true);
    for (const x of [5, 12, 19]) expect(verde(desenho[8][x])).toBe(false);
  });

  it("@spec:AC-562 a área pronta cobre o cômodo de 5 × 5 e contorna as construções dos cantos", () => {
    const nomes = ["area-cura-0", "area-cura-1", "area-cura-2", "area-cura-3"] as const;
    expect(area.animations["area-cura"]).toEqual(nomes);
    for (const nome of nomes) {
      expect(area.frames[nome].frame).toMatchObject({ w: 80, h: 80 });
      const desenho = pixels("efeitos/area-cura", area.frames[nome].frame);
      // o fio verde nos quatro lados, o chão tingido e a cruz do meio
      for (const [x, y] of [[40, 3], [40, 76], [3, 40], [76, 40], [40, 40], [25, 25]]) expect(verde(desenho[y][x])).toBe(true);
      // o contorno dá a volta em cada canto (16 × 16), sem entrar nele
      for (const [x, y] of [[19, 10], [10, 19], [60, 10], [69, 19], [19, 69], [10, 60], [60, 69], [69, 60]]) expect(verde(desenho[y][x])).toBe(true);
      for (const [x, y] of [[0, 0], [64, 0], [0, 64], [64, 64]]) {
        expect(desenho.slice(y, y + 16).flatMap((linha) => linha.slice(x, x + 16)).every(([, , , a]) => a === 0)).toBe(true);
      }
    }
  });

  it("@spec:AC-567 o piso das casas é de lajes de pedra, diferente do chão da caverna", () => {
    for (const nome of ["piso-casa-0", "piso-casa-1", "piso-casa-2", "piso-casa-3", "piso-casa-sombra"] as const) {
      expect(tiles.frames[nome].frame).toMatchObject({ w: 16, h: 16 });
      const desenho = pixels("tiles/caverna", tiles.frames[nome].frame);
      // opaco no tile inteiro: nada do chão de baixo aparece
      expect(desenho.flat().every(([, , , a]) => a === 255)).toBe(true);
    }
    expect(pixels("tiles/caverna", tiles.frames["piso-casa-0"].frame)).not.toEqual(pixels("tiles/caverna", tiles.frames["chao-0"].frame));
  });
});
