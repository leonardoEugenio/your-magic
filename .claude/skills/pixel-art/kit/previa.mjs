// =====================================================================
//  previa.mjs: fonte bitmap 5x7 e as pranchas de conferência (sprites ampliados com nome embaixo).
//  Só serve pra VER a arte; o jogo usa os PNG de public/sprites/.
// =====================================================================
import { Tela, cor } from './pixel.mjs';

const F = {
  ' ': [0, 0, 0, 0, 0, 0, 0],
  A: [14, 17, 17, 31, 17, 17, 17], B: [30, 17, 17, 30, 17, 17, 30], C: [14, 17, 16, 16, 16, 17, 14], D: [28, 18, 17, 17, 17, 18, 28],
  E: [31, 16, 16, 30, 16, 16, 31], F: [31, 16, 16, 30, 16, 16, 16], G: [14, 17, 16, 23, 17, 17, 15], H: [17, 17, 17, 31, 17, 17, 17],
  I: [14, 4, 4, 4, 4, 4, 14], J: [7, 2, 2, 2, 2, 18, 12], K: [17, 18, 20, 24, 20, 18, 17], L: [16, 16, 16, 16, 16, 16, 31],
  M: [17, 27, 21, 21, 17, 17, 17], N: [17, 17, 25, 21, 19, 17, 17], O: [14, 17, 17, 17, 17, 17, 14], P: [30, 17, 17, 30, 16, 16, 16],
  Q: [14, 17, 17, 17, 21, 18, 13], R: [30, 17, 17, 30, 20, 18, 17], S: [15, 16, 16, 14, 1, 1, 30], T: [31, 4, 4, 4, 4, 4, 4],
  U: [17, 17, 17, 17, 17, 17, 14], V: [17, 17, 17, 17, 17, 10, 4], W: [17, 17, 17, 21, 21, 21, 10], X: [17, 17, 10, 4, 10, 17, 17],
  Y: [17, 17, 17, 10, 4, 4, 4], Z: [31, 1, 2, 4, 8, 16, 31],
  0: [14, 17, 19, 21, 25, 17, 14], 1: [4, 12, 4, 4, 4, 4, 14], 2: [14, 17, 1, 2, 4, 8, 31], 3: [31, 2, 4, 2, 1, 17, 14],
  4: [2, 6, 10, 18, 31, 2, 2], 5: [31, 16, 30, 1, 1, 17, 14], 6: [6, 8, 16, 30, 17, 17, 14], 7: [31, 1, 2, 4, 8, 8, 8],
  8: [14, 17, 17, 14, 17, 17, 14], 9: [14, 17, 17, 15, 1, 2, 12],
  '.': [0, 0, 0, 0, 0, 12, 12], '-': [0, 0, 0, 31, 0, 0, 0], '/': [1, 1, 2, 4, 8, 16, 16], ':': [0, 12, 12, 0, 12, 12, 0], _: [0, 0, 0, 0, 0, 0, 31],
};
const semAcento = (s) => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase();
export const larguraTexto = (s, n = 1) => Math.max(0, semAcento(s).length * 6 - 1) * n;
export function escrever(t, s, x, y, c = '#ffffff', n = 1) {
  [...semAcento(s)].forEach((ch, k) => (F[ch] || F[' ']).forEach((bits, r) => {
    for (let b = 0; b < 5; b++) if (bits & (16 >> b)) t.r(x + (k * 6 + b) * n, y + r * n, n, n, c);
  }));
  return t;
}

// prancha: [{ nome, tela }] lado a lado, ampliados `zoom` vezes, com o nome embaixo
export function prancha(itens, { zoom = 6, colunas = 8, fundo = '#1b1424', xadrez = '#221a2e', titulo = '' } = {}) {
  const cw = Math.max(...itens.map((i) => i.tela.w)) * zoom, ch = Math.max(...itens.map((i) => i.tela.h)) * zoom;
  const cel = Math.max(cw, ...itens.map((i) => larguraTexto(i.nome, 2))) + 24, lin = ch + 40;
  const cols = Math.min(colunas, itens.length), topo = titulo ? 40 : 12;
  const t = new Tela(cols * cel + 12, topo + Math.ceil(itens.length / cols) * lin + 8);
  t.r(0, 0, t.w, t.h, fundo);
  if (titulo) escrever(t, titulo, 16, 12, '#f2c24a', 3);
  itens.forEach((it, i) => {
    const x0 = 12 + (i % cols) * cel, y0 = topo + Math.floor(i / cols) * lin;
    for (let y = 0; y < ch; y += zoom * 2) for (let x = 0; x < cel - 12; x += zoom * 2) if (((x + y) / (zoom * 2)) % 2) t.r(x0 + x, y0 + y, zoom * 2, zoom * 2, xadrez);
    const z = it.tela.ampliada(zoom);
    t.colar(z, x0 + Math.floor((cel - 12 - z.w) / 2), y0 + ch - z.h);
    escrever(t, it.nome, x0, y0 + ch + 10, '#c9bde0', 2);
  });
  return t;
}

// fundo liso (útil pra montar cena de prévia)
export function liso(w, h, c) { const t = new Tela(w, h); t.r(0, 0, w, h, cor(c)); return t; }
