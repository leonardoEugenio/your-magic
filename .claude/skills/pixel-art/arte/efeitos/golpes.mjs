// =====================================================================
//  GOLPES de perto: o corte da espada e o soco, em pixel art (luz e vento: sem contorno, tons à mão).
//
//  A espada tem um combo de 4 golpes (só aparência; o acerto é o mesmo em todos). Desenhados mirando
//  para a direita, com a âncora na mão; o jogo gira para a mira:
//  espada-0..3    40 x 48. Corte em lua: risco fino que abre numa lua estreita, com brilho na ponta, e some
//                 em pontilhado. Golpe 1 (de cima para baixo) e, espelhado, golpe 2 (de baixo para cima).
//  varrida-0..3   56 x 60. Golpe 3: varrida de lado, um arco bem aberto na frente do boneco.
//  estocada-0..3  36 x 16. Golpe 4: estocada reta que fecha o combo.
//  Mais finos e mais rápidos que o corte do machado (efeitos/machado): a espada é leve.
//  punho          8 x 8, âncora no centro. O punho fechado do soco, mirando para a direita (o jogo gira).
//  estalo-0..2    16 x 16, âncora no centro. O estalo do soco no ponto mais esticado: estrela que abre e some.
//
//  Cores: a espada é ciano (rampa `magia`, a mesma do dash dela); o machado é lilás. O punho usa a rampa
//  `pele` do aventureiro; o estalo é branco e amarelo (rampa `fogo`).
// =====================================================================
import { Tela, tom, BAYER4, TINTA } from '../../kit/pixel.mjs';

const BRANCO = '#ffffff';
const M = (i) => tom('magia', i);                 // 0 quase branco · 1 ciano · 2 azul · 3 azul escuro
const F = (i) => tom('fogo', i);
const P = (i) => tom('pele', i);
const bayer = (x, y) => BAYER4[y & 3][x & 3];

function pintarCorte(t, x, y, forca) {
  if (forca > 0.8) t.p(x, y, BRANCO);
  else if (forca > 0.6) t.p(x, y, M(0));
  else if (forca > 0.4) t.p(x, y, M(1));
  else if (forca > 0.24) { if (bayer(x, y) < 11) t.p(x, y, M(1)); }
  else if (forca > 0.1) { if (bayer(x, y) < 6) t.p(x, y, M(2)); }
}

// ---------------------------------------------------------------------
//  ESPADA: os cortes do combo. Todos desenhados mirando para a direita; o jogo gira para a mira.
// ---------------------------------------------------------------------
// Um corte em arco em volta da mão. `passos`: de que ângulo a que ângulo vai, grossura e força, por quadro.
function corte(q, { w, h, mao, raio, passos, brilho }) {
  const t = new Tela(w, h);
  const { de, ate, grossura, forca } = passos[q];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const dx = x + 0.5 - mao.x, dy = y + 0.5 - mao.y;
    const r = Math.hypot(dx, dy);
    const ang = (Math.atan2(dy, dx) * 180) / Math.PI;
    if (ang < de || ang > ate) continue;
    const s = (ang - de) / (ate - de);             // 0 no começo do corte, 1 na ponta
    const larg = grossura * Math.sin(Math.PI * Math.min(1, s * 0.9 + 0.08)) ** 0.8 * (0.35 + 0.65 * s);
    if (r > raio || r < raio - larg) continue;
    const v = (raio - r) / Math.max(1, larg);
    pintarCorte(t, x, y, forca * (0.45 + 0.55 * s) * (1 - 0.45 * v) + (v < 0.3 ? 0.16 * forca + 0.05 : 0));
  }
  const ponta = (ang, dist) => [Math.floor(mao.x + Math.cos((ang * Math.PI) / 180) * dist), Math.floor(mao.y + Math.sin((ang * Math.PI) / 180) * dist)];
  if (q === 1) {                                    // brilho seco na ponta da lâmina
    const [x, y] = ponta(brilho, raio - 1);
    t.r(x - 2, y, 5, 1, BRANCO); t.r(x, y - 2, 1, 5, BRANCO);
    t.p(x - 1, y - 1, M(0)); t.p(x + 1, y + 1, M(0)); t.p(x + 1, y - 1, M(0)); t.p(x - 1, y + 1, M(0));
  }
  if (q === 2) { const [x, y] = ponta(brilho + 4, raio - 1); t.r(x - 1, y, 3, 1, M(0)); t.r(x, y - 1, 1, 3, M(0)); t.p(...ponta(brilho + 14, raio + 2), M(1)); }
  if (q === 3) { t.p(...ponta(brilho + 16, raio + 3), M(2)); t.p(...ponta(brilho - 4, raio + 3), M(1)); }
  return t;
}

// Corte em lua (golpes 1 e 2 do combo; o 2 é o mesmo desenho espelhado, de baixo para cima).
const LUA = {
  w: 40, h: 48, mao: { x: 14, y: 24 }, raio: 21, brilho: 56,
  passos: [
    { de: -100, ate: -20, grossura: 2.6, forca: 1 },
    { de: -100, ate: 58, grossura: 6.5, forca: 1 },
    { de: -50, ate: 62, grossura: 4.5, forca: 0.52 },
    { de: 0, ate: 64, grossura: 2.6, forca: 0.26 },
  ],
};
// Varrida de lado (golpe 3): um arco bem aberto, quase a volta toda na frente do boneco.
const VARRIDA = {
  w: 56, h: 60, mao: { x: 26, y: 30 }, raio: 24, brilho: 122,
  passos: [
    { de: -130, ate: -30, grossura: 3, forca: 1 },
    { de: -130, ate: 124, grossura: 7.5, forca: 1 },
    { de: -40, ate: 128, grossura: 5, forca: 0.52 },
    { de: 50, ate: 130, grossura: 3, forca: 0.26 },
  ],
};

// Estocada (golpe 4, o que fecha o combo): um risco reto e comprido na direção da mira,
// grosso perto da ponta, com duas linhas de velocidade e um brilho forte na ponta.
const SW = 36, SH = 16, SMAO = { x: 4, y: 8 };
function estocada(q) {
  const t = new Tela(SW, SH);
  const fim = [19, 30, 31, 32][q], comeco = [7, 7, 15, 24][q], forca = [1, 1, 0.5, 0.24][q], meio = [1.2, 3.2, 2.2, 1.2][q];
  for (let y = 0; y < SH; y++) for (let x = comeco; x <= fim; x++) {
    const s = (x - comeco) / Math.max(1, fim - comeco);       // 0 na mão, 1 na ponta
    const larg = meio * Math.min(1, s * 1.6 + 0.15) * (s > 0.86 ? (1 - s) / 0.14 : 1);   // afina na mão e fecha em ponta
    const d = Math.abs(y + 0.5 - SMAO.y);
    if (d > larg) continue;
    pintarCorte(t, x, y, forca * (0.4 + 0.6 * s) * (1 - 0.5 * (d / Math.max(0.5, larg))) + (d < 0.6 ? 0.2 * forca : 0));
  }
  if (q === 1) {
    t.r(12, 3, 10, 1, M(1)); t.r(9, 12, 12, 1, M(1));          // linhas de velocidade
    t.r(28, 8, 5, 1, BRANCO); t.r(30, 5, 1, 7, BRANCO); t.p(29, 7, M(0)); t.p(31, 7, M(0)); t.p(29, 9, M(0)); t.p(31, 9, M(0));
  }
  if (q === 2) { t.r(18, 3, 6, 1, M(2)); t.r(16, 12, 6, 1, M(2)); t.r(30, 8, 3, 1, M(0)); t.r(31, 7, 1, 3, M(0)); }
  if (q === 3) { t.p(32, 4, M(1)); t.p(32, 12, M(1)); }
  return t;
}

// ---------------------------------------------------------------------
//  SOCO
// ---------------------------------------------------------------------
// Punho fechado mirando para a direita: os nós dos dedos na frente (claros), o polegar embaixo.
function punho() {
  const t = new Tela(8, 8);
  t.r(1, 2, 5, 4, P(1));                            // a mão
  t.r(5, 2, 2, 4, P(0));                            // nós dos dedos, na frente
  t.r(1, 5, 4, 1, P(2));                            // sombra embaixo
  t.p(3, 4, P(2)); t.p(4, 4, P(2));                 // polegar dobrado
  t.p(6, 3, P(1)); t.p(6, 5, P(1));                 // vãos entre os dedos
  // contorno na cor escura do material
  for (let x = 1; x <= 6; x++) { t.p(x, 1, TINTA); t.p(x, 6, TINTA); }
  for (let y = 2; y <= 5; y++) { t.p(0, y, TINTA); t.p(7, y, TINTA); }
  return t;
}

function estalo(q) {
  const t = new Tela(16, 16);
  const c = 8;
  if (q === 0) {                                    // miolo cheio com quatro pontas curtas
    t.r(c - 2, c - 2, 4, 4, BRANCO);
    t.r(c - 4, c - 1, 8, 2, F(0)); t.r(c - 1, c - 4, 2, 8, F(0));
    t.r(c - 1, c - 1, 2, 2, BRANCO);
  } else if (q === 1) {                             // estrela aberta: pontas compridas e diagonais
    t.r(c - 6, c - 1, 12, 2, F(0)); t.r(c - 1, c - 6, 2, 12, F(0));
    t.r(c - 3, c - 1, 6, 2, BRANCO); t.r(c - 1, c - 3, 2, 6, BRANCO);
    for (const [dx, dy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { t.p(c - 0.5 + dx * 3.5, c - 0.5 + dy * 3.5, F(1)); t.p(c - 0.5 + dx * 4.5, c - 0.5 + dy * 4.5, F(1)); }
  } else {                                          // só as pontas, longe do centro, apagando
    for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) { t.p(c - 0.5 + dx * 6.5, c - 0.5 + dy * 6.5, F(1)); t.p(c - 0.5 + dx * 5.5, c - 0.5 + dy * 5.5, F(1)); }
    for (const [dx, dy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) t.p(c - 0.5 + dx * 5.5, c - 0.5 + dy * 5.5, F(2));
  }
  return t;
}

export default function () {
  const quadros = {};
  for (let q = 0; q < 4; q++) quadros[`espada-${q}`] = corte(q, LUA);
  for (let q = 0; q < 4; q++) quadros[`varrida-${q}`] = corte(q, VARRIDA);
  for (let q = 0; q < 4; q++) quadros[`estocada-${q}`] = estocada(q);
  quadros.punho = punho();
  for (let q = 0; q < 3; q++) quadros[`estalo-${q}`] = estalo(q);
  const ancoras = {};
  for (let q = 0; q < 4; q++) {
    ancoras[`espada-${q}`] = { x: LUA.mao.x / LUA.w, y: LUA.mao.y / LUA.h };
    ancoras[`varrida-${q}`] = { x: VARRIDA.mao.x / VARRIDA.w, y: VARRIDA.mao.y / VARRIDA.h };
    ancoras[`estocada-${q}`] = { x: SMAO.x / SW, y: SMAO.y / SH };
  }
  const quatro = (nome) => [0, 1, 2, 3].map((q) => `${nome}-${q}`);
  const animacoes = { espada: quatro('espada'), varrida: quatro('varrida'), estocada: quatro('estocada'), estalo: [0, 1, 2].map((q) => `estalo-${q}`) };
  return [{ nome: 'efeitos/golpes', quadros, animacoes, ancora: { x: 0.5, y: 0.5 }, ancoras, colunas: 4, zoomPrevia: 8, fps: 12 }];
}
