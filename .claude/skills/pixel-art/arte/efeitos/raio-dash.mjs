// =====================================================================
//  RAIO DO DASH (be22): o rastro reto, mágico e imponente que o dash da Espada deixa.
//  Folha de 4 colunas, uma linha por peça; a grade é a do maior quadro (o escudo, 32 x 32),
//  e as peças de 16 x 16 ficam no canto de cima e da esquerda de cada casa da grade:
//  - raio-0..2: o corpo do raio, IGUAL em toda a largura (o jogo estica do começo do dash
//    até o boneco). Halo grosso, brilho e miolo branco; afina e esfria a cada quadro.
//  - ponta-0..2: a ponta do raio, que nasce fina do boneco (x 0) e engrossa até a altura
//    do raio (x 15), arredondada; os mesmos tons e quadros de raio-0..2. O jogo a espelha na
//    outra ponta.
//  - arco-0..3: um pedaço de relâmpago em zigue-zague de 1 célula, que NÃO estica: o jogo
//    põe um por célula do caminho. Entra e sai no meio da altura, então os pedaços emendam.
//  - escudo-0..3 (32 x 32, 2 células): semicírculo de energia em volta do boneco (centro do
//    quadro), aberto para a direita (o lado da cauda), com as pontas curvando até as bordas do
//    raio no x 31. Traço de relâmpago que treme a cada quadro.
//  - faisca-0..3: estrela de 4 pontas grande que brilha, gira e se apaga.
//  - estouro-0..3: clarão redondo que vira anel e se espalha (na ponta e no começo do dash).
//  É luz: sem contorno, tons da rampa `magia` pintados à mão.
// =====================================================================
import { Tela, tom, sorte } from '../../kit/pixel.mjs';

const S = 16;
const M = (i) => tom('magia', i);
const BRANCO = '#ffffff';
const HALO = 'rgba(58,74,184,0.55)';

// Linhas do raio de cima para baixo, por quadro (null = vazio). Simétrico em volta de y 7,5.
const RAIO = [
  [null, HALO, HALO, M(3), M(3), M(2), M(1), BRANCO, BRANCO, M(1), M(2), M(3), M(3), HALO, HALO, null],
  [null, null, null, HALO, M(3), M(2), M(1), M(0), M(0), M(1), M(2), M(3), HALO, null, null, null],
  [null, null, null, null, null, HALO, M(3), M(2), M(2), M(3), HALO, null, null, null, null, null],
];

function raio(q) {
  const t = new Tela(S, S);
  RAIO[q].forEach((c, y) => { if (c) t.r(0, y, S, 1, c); });
  return t;
}

// Ponta: cada linha do raio começa mais para a direita quanto mais longe do meio,
// numa curva (ponta arredondada que afina até 2 pixels no x 0).
function ponta(q) {
  const t = new Tela(S, S);
  const linhas = RAIO[q].map((c, y) => (c ? y : null)).filter((y) => y !== null);
  const meio = 7.5;
  const meiaAltura = Math.max(...linhas.map((y) => Math.abs(y + 0.5 - meio - 0.5))) || 1;
  RAIO[q].forEach((c, y) => {
    if (!c) return;
    const d = Math.abs(y + 0.5 - (meio + 0.5)) / meiaAltura;
    const inicio = Math.round((S - 1) * d ** 1.1);
    t.r(inicio, y, S - inicio, 1, c);
  });
  return t;
}

// Relâmpago: pontos em zigue-zague de x 0 a 15, começando e terminando em y 7,5.
function arco(q) {
  const t = new Tela(S, S);
  const r = sorte(40 + q);
  const pontos = [[0, 7]];
  for (let x = 3; x < S - 1; x += 3) pontos.push([x, 7 + Math.round((r() - 0.5) * 7)]);
  pontos.push([S - 1, 7]);
  for (let i = 0; i < pontos.length - 1; i++) {
    const [x0, y0] = pontos[i];
    const [x1, y1] = pontos[i + 1];
    t.linha(x0, y0 - 1, x1, y1 - 1, M(1));                         // brilho em volta
    t.linha(x0, y0 + 1, x1, y1 + 1, M(1));
    t.linha(x0, y0, x1, y1, BRANCO);                                // miolo
  }
  // Galho curto que escapa do relâmpago.
  const [gx, gy] = pontos[1 + (q % (pontos.length - 2))];
  t.linha(gx, gy, gx + 2, gy + (q % 2 ? 3 : -3), M(0));
  return t;
}

// Linha de relâmpago grossa: halo de 2 pixels, brilho de 1 e miolo branco de 2.
function traco(t, pontos) {
  const camadas = [[2, HALO], [1, M(1)], [0, BRANCO]];
  for (const [grossura, cor] of camadas) {
    for (let i = 0; i < pontos.length - 1; i++) {
      const [x0, y0] = pontos[i].map(Math.round);
      const [x1, y1] = pontos[i + 1].map(Math.round);
      for (let dy = -grossura; dy <= grossura; dy++) for (let dx = -grossura; dx <= grossura; dx++) {
        if (Math.abs(dx) + Math.abs(dy) > grossura + (grossura === 0 ? 1 : 0)) continue;
        t.linha(x0 + dx, y0 + dy, x1 + dx, y1 + dy, cor);
      }
    }
  }
}

function escudo(q) {
  const E = 32, c = 16, raio = 12;
  const t = new Tela(E, E);
  const r = sorte(70 + q);
  const treme = () => (r() - 0.5) * 2.4;
  // Véu de energia transparente dentro do arco (a frente do boneco).
  for (let y = 0; y < E; y++) for (let x = 0; x < c; x++) {
    const d = Math.hypot(x + 0.5 - c, y + 0.5 - c);
    if (d > 7 && d < raio - 1) t.p(x, y, 'rgba(122,232,255,0.18)');
  }
  // Semicírculo do lado de baixo (90°) pela frente (180°) até em cima (270°).
  const arco = [];
  for (let a = 90; a <= 270; a += 15) {
    const ang = (a * Math.PI) / 180;
    const rr = raio + (a === 90 || a === 270 ? 0 : treme());
    arco.push([c + Math.cos(ang) * rr, c + Math.sin(ang) * rr]);
  }
  // As pontas voltam até as bordas do raio (1 célula = 16 px de altura: y 8 e 23) no x 31.
  const cima = [[c, c - raio], [c + 7, c - raio + 2 + treme()], [E - 1, 8]];
  const baixo = [[E - 1, 23], [c + 7, c + raio - 2 + treme()], [c, c + raio]];
  traco(t, [...baixo, ...arco, ...cima.slice(1)]);
  // Faíscas soltas em volta da frente, diferentes a cada quadro.
  for (let i = 0; i < 7; i++) {
    const ang = Math.PI / 2 + r() * Math.PI;
    const d = raio + 3 + r() * 1.5;
    const [x, y] = [Math.round(c + Math.cos(ang) * d), Math.round(c + Math.sin(ang) * d)];
    t.p(x, y, i % 2 ? M(0) : BRANCO);
    if (i % 3 === 0) t.p(x + 1, y, M(1));
  }
  return t;
}

// Estrela de 4 pontas: grande e branca, depois menor e girada (x), por fim um ponto.
function faisca(q) {
  const t = new Tela(S, S);
  const c = 7;
  if (q === 0) {
    t.r(c, 1, 2, 14, M(1)); t.r(1, c, 14, 2, M(1));
    t.r(c, 4, 2, 8, M(0)); t.r(4, c, 8, 2, M(0));
    t.r(c - 1, c - 1, 4, 4, M(0)); t.r(c, c, 2, 2, BRANCO);
  } else if (q === 1) {
    t.r(c, 3, 2, 10, M(2)); t.r(3, c, 10, 2, M(2));
    t.r(c, 5, 2, 6, M(1)); t.r(5, c, 6, 2, M(1)); t.r(c, c, 2, 2, M(0));
  } else if (q === 2) {
    for (let d = 2; d <= 4; d++) for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) t.p(c + (sx > 0 ? 1 : 0) + sx * d, c + (sy > 0 ? 1 : 0) + sy * d, M(2));
    t.r(c, c, 2, 2, M(1));
  } else {
    t.r(c, c, 2, 2, M(3));
  }
  return t;
}

// Estouro: clarão cheio → anel largo com raios → anel fino espalhado → poucos pontos.
function estouro(q) {
  const t = new Tela(S, S);
  const c = 7.5;
  if (q === 0) {
    t.e(8, 8, 7.5, 7.5, M(2)); t.e(8, 8, 5.5, 5.5, M(1)); t.e(8, 8, 3.5, 3.5, M(0)); t.e(8, 8, 2, 2, BRANCO);
  } else if (q === 1) {
    t.e(8, 8, 7.5, 7.5, M(1)); t.e(8, 8, 5.5, 5.5, 'rgba(0,0,0,0)');
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      const d = Math.hypot(x + 0.5 - 8, y + 0.5 - 8);
      if (d < 5.5) t.apagar(x, y);
    }
    t.e(8, 8, 2.5, 2.5, M(0));
    for (const [x, y] of [[8, 0], [8, 15], [0, 8], [15, 8]]) t.p(x, y, BRANCO);
  } else if (q === 2) {
    for (let a = 0; a < 16; a++) {
      const ang = (a / 16) * Math.PI * 2;
      t.p(Math.round(c + Math.cos(ang) * 7), Math.round(c + Math.sin(ang) * 7), a % 2 ? M(2) : M(1));
    }
  } else {
    for (let a = 0; a < 8; a++) {
      const ang = (a / 8) * Math.PI * 2 + 0.3;
      t.p(Math.round(c + Math.cos(ang) * 7.5), Math.round(c + Math.sin(ang) * 7.5), M(3));
    }
  }
  return t;
}

export default function () {
  const quadros = {};
  for (let q = 0; q < 3; q++) quadros[`raio-${q}`] = raio(q);
  quadros['raio-vazio'] = new Tela(S, S);        // completa a linha: a folha fica em grade de 4
  for (let q = 0; q < 3; q++) quadros[`ponta-${q}`] = ponta(q);
  quadros['ponta-vazio'] = new Tela(S, S);
  for (let q = 0; q < 4; q++) quadros[`arco-${q}`] = arco(q);
  for (let q = 0; q < 4; q++) quadros[`escudo-${q}`] = escudo(q);
  for (let q = 0; q < 4; q++) quadros[`faisca-${q}`] = faisca(q);
  for (let q = 0; q < 4; q++) quadros[`estouro-${q}`] = estouro(q);
  const animacoes = {
    raio: ['raio-0', 'raio-1', 'raio-2'],
    ponta: ['ponta-0', 'ponta-1', 'ponta-2'],
    arco: ['arco-0', 'arco-1', 'arco-2', 'arco-3'],
    escudo: ['escudo-0', 'escudo-1', 'escudo-2', 'escudo-3'],
    faisca: ['faisca-0', 'faisca-1', 'faisca-2', 'faisca-3'],
    estouro: ['estouro-0', 'estouro-1', 'estouro-2', 'estouro-3'],
  };
  return [{ nome: 'efeitos/raio-dash', quadros, animacoes, ancora: { x: 0.5, y: 0.5 }, colunas: 4, zoomPrevia: 10, fps: 12 }];
}
