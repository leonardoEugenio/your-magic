// =====================================================================
//  DASH DA ESPADA (clique direito), refeito: um "corte relâmpago". O boneco atravessa o caminho deixando
//  um risco de lâmina reto e afiado, e fecha com um corte grande em meia-lua na chegada.
//  (As sombras ciano do boneco pelo caminho o jogo faz com o próprio desenho do boneco, pintado.)
//  Tudo desenhado com o dash indo para a DIREITA; o jogo gira para a direção do dash.
//
//  rastro-0..2    16 x 16. O corpo do risco, igual em toda a largura: o jogo põe um ao lado do outro do
//                 começo do dash até o boneco. Miolo branco fino, borda ciano; afina e some em pontilhado.
//  ponta-0..2     16 x 16. A ponta do risco no começo do dash: afina até fechar (à esquerda).
//  final-0..3     40 x 64, âncora no boneco (10, 32). O corte da chegada: meia-lua grande à frente do
//                 boneco, que abre, brilha e some em pontilhado.
//  faisca-0..3    8 x 8. Estrelinha que brilha e apaga, espalhada pelo caminho.
//
//  É luz: sem contorno, tons da rampa `magia` (o ciano da espada) pintados à mão.
// =====================================================================
import { Tela, tom, BAYER4 } from '../../kit/pixel.mjs';

const S = 16;
const M = (i) => tom('magia', i);
const BRANCO = '#ffffff';
const bayer = (x, y) => BAYER4[y & 3][x & 3];

// Meia-grossura do risco em cada quadro e o que pintar a cada distância do meio.
const MEIA = [4, 2.5, 1.5];
function corRisco(q, d, x, y) {
  if (q === 0) return d < 1 ? BRANCO : d < 2 ? M(0) : d < 3 ? M(1) : M(2);
  if (q === 1) return d < 1 ? M(0) : d < 2 ? M(1) : (bayer(x, y) < 10 ? M(2) : null);
  return bayer(x, y) < 8 ? (d < 1 ? M(1) : M(2)) : null;
}

// `afina`: 0 = corpo (grossura cheia em toda a largura); 1 = ponta (fecha à esquerda).
function risco(q, afina) {
  const t = new Tela(S, S);
  for (let x = 0; x < S; x++) {
    const meia = MEIA[q] * (afina ? ((x + 1) / S) ** 0.8 : 1);
    for (let y = 0; y < S; y++) {
      const d = Math.abs(y + 0.5 - S / 2);
      if (d > meia) continue;
      const c = corRisco(q, d, x, y);
      if (c) t.p(x, y, c);
    }
  }
  if (!afina && q === 0) { t.r(2, 2, 5, 1, M(1)); t.r(9, 13, 5, 1, M(1)); }     // linhas de velocidade
  if (!afina && q === 1) { t.r(4, 3, 3, 1, M(2)); t.r(10, 12, 3, 1, M(2)); }
  return t;
}

// Corte da chegada: meia-lua simétrica à frente do boneco.
const FW = 40, FH = 64, BONECO = { x: 10, y: 32 }, RAIO = 27;
const FINAL = [
  { abre: 40, grossura: 4, forca: 1 },
  { abre: 78, grossura: 10, forca: 1 },
  { abre: 84, grossura: 7, forca: 0.52 },
  { abre: 88, grossura: 4, forca: 0.26 },
];
function pintar(t, x, y, f) {
  if (f > 0.8) t.p(x, y, BRANCO);
  else if (f > 0.6) t.p(x, y, M(0));
  else if (f > 0.4) t.p(x, y, M(1));
  else if (f > 0.24) { if (bayer(x, y) < 11) t.p(x, y, M(1)); }
  else if (f > 0.1) { if (bayer(x, y) < 6) t.p(x, y, M(2)); }
}
function final(q) {
  const t = new Tela(FW, FH);
  const { abre, grossura, forca } = FINAL[q];
  for (let y = 0; y < FH; y++) for (let x = 0; x < FW; x++) {
    const dx = x + 0.5 - BONECO.x, dy = y + 0.5 - BONECO.y;
    const r = Math.hypot(dx, dy);
    const ang = Math.abs((Math.atan2(dy, dx) * 180) / Math.PI);
    if (ang > abre) continue;
    const larg = grossura * Math.cos(((ang / abre) * Math.PI) / 2) ** 0.7;     // grossa no meio, fecha nas pontas
    if (r > RAIO || r < RAIO - larg) continue;
    const v = (RAIO - r) / Math.max(1, larg);
    pintar(t, x, y, forca * (1 - 0.5 * v) + (v < 0.3 ? 0.18 * forca : 0));
  }
  if (q === 1) { const x = BONECO.x + RAIO - 1, y = BONECO.y; t.r(x - 3, y, 7, 1, BRANCO); t.r(x, y - 3, 1, 7, BRANCO); }
  if (q === 2) { const x = BONECO.x + RAIO, y = BONECO.y; t.r(x - 1, y, 3, 1, M(0)); t.r(x, y - 1, 1, 3, M(0)); }
  return t;
}

function faisca(q) {
  const t = new Tela(8, 8);
  if (q === 0) { t.r(1, 3, 6, 2, M(0)); t.r(3, 1, 2, 6, M(0)); t.r(3, 3, 2, 2, BRANCO); }
  else if (q === 1) { t.r(2, 3, 4, 2, M(1)); t.r(3, 2, 2, 4, M(1)); t.r(3, 3, 2, 2, M(0)); }
  else if (q === 2) { t.r(3, 3, 2, 2, M(1)); t.p(1, 1, M(2)); t.p(6, 6, M(2)); t.p(6, 1, M(2)); t.p(1, 6, M(2)); }
  else t.p(3, 3, M(2));
  return t;
}

export default function () {
  const quadros = {};
  for (let q = 0; q < 3; q++) quadros[`rastro-${q}`] = risco(q, 0);
  for (let q = 0; q < 3; q++) quadros[`ponta-${q}`] = risco(q, 1);
  for (let q = 0; q < 4; q++) quadros[`final-${q}`] = final(q);
  for (let q = 0; q < 4; q++) quadros[`faisca-${q}`] = faisca(q);
  const ancoras = {};
  for (let q = 0; q < 4; q++) ancoras[`final-${q}`] = { x: BONECO.x / FW, y: BONECO.y / FH };
  const n = (nome, total) => Array.from({ length: total }, (_, q) => `${nome}-${q}`);
  const animacoes = { rastro: n('rastro', 3), ponta: n('ponta', 3), final: n('final', 4), faisca: n('faisca', 4) };
  return [{ nome: 'efeitos/dash-espada', quadros, animacoes, ancora: { x: 0.5, y: 0.5 }, ancoras, colunas: 4, zoomPrevia: 6, fps: 12 }];
}
