// =====================================================================
//  RAIO DO DASH (be22): o rastro reto e mágico que o dash da Espada deixa.
//  - raio-0..2: pedaço de 16 x 8 do raio, IGUAL em toda a largura (o jogo estica na horizontal
//    do começo do dash até o boneco). Afina e esfria a cada quadro, até sumir.
//  - faisca-0..3: partícula de 8 x 8 (estrela de 4 pontas que brilha, gira e se apaga).
//  É luz: sem contorno, tons da rampa `magia` pintados à mão.
// =====================================================================
import { Tela, tom } from '../../kit/pixel.mjs';

const M = (i) => tom('magia', i);

// Linhas do raio, de cima pra baixo, por quadro (null = vazio). Miolo branco no quadro 0.
const LINHAS = [
  [M(3), M(2), M(1), '#ffffff', '#ffffff', M(1), M(2), M(3)],
  [null, M(3), M(2), M(0), M(0), M(2), M(3), null],
  [null, null, M(3), M(2), M(2), M(3), null, null],
];

function raio(q) {
  const t = new Tela(16, 8);
  LINHAS[q].forEach((c, y) => { if (c) t.r(0, y, 16, 1, c); });
  return t;
}

// Estrela de 4 pontas: grande e branca, depois menor, girada (x) e por fim um ponto.
function faisca(q) {
  const t = new Tela(8, 8);
  if (q === 0) {
    t.r(3, 0, 2, 8, M(1)); t.r(0, 3, 8, 2, M(1));
    t.r(3, 2, 2, 4, M(0)); t.r(2, 3, 4, 2, M(0)); t.r(3, 3, 2, 2, '#ffffff');
  } else if (q === 1) {
    t.r(3, 1, 2, 6, M(2)); t.r(1, 3, 6, 2, M(2)); t.r(3, 3, 2, 2, M(0));
  } else if (q === 2) {
    for (const [x, y] of [[2, 2], [5, 2], [2, 5], [5, 5]]) t.p(x, y, M(2));
    t.r(3, 3, 2, 2, M(1));
  } else {
    t.r(3, 3, 2, 2, M(3));
  }
  return t;
}

export default function () {
  const quadros = {};
  for (let q = 0; q < 3; q++) quadros[`raio-${q}`] = raio(q);
  quadros['raio-vazio'] = new Tela(16, 8);       // completa a linha: a folha fica em grade de 4
  for (let q = 0; q < 4; q++) quadros[`faisca-${q}`] = faisca(q);
  const animacoes = { raio: ['raio-0', 'raio-1', 'raio-2'], faisca: ['faisca-0', 'faisca-1', 'faisca-2', 'faisca-3'] };
  return [{ nome: 'efeitos/raio-dash', quadros, animacoes, ancora: { x: 0.5, y: 0.5 }, colunas: 4, zoomPrevia: 12, fps: 12 }];
}
