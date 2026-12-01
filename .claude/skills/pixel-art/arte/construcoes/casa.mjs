// =====================================================================
//  TELHADO DA CASA (uma folha por time). Um quadro grande de 7 x 7 tiles (112 x 112) que cobre a casa
//  INTEIRA (paredes, pilares e porta), de quina a quina.
//    telhado-direita  : a porta fica no lado direito (casa vermelha)
//    telhado-esquerda : o mesmo, espelhado (casa azul)
//  Leitura de longe: telhado de quatro águas na cor do time (luz vem de cima-esquerda), cumeeira com
//  uma esfera dourada, "L" de pedra em cada quina (são os PILARES que seguram o telhado) e, no meio do
//  lado da porta, um pequeno relevo: o alto da porta dourada com a verga do time e as lanternas acesas.
// =====================================================================
import { Tela, PALETA, base, tom, misturar } from '../../kit/pixel.mjs';

const N = 112;            // lado do telhado em pixels (7 tiles de 16)
const BEIRAL = 6;         // largura da borda (o beiral) em volta
const PILAR = 32;         // quanto de cada lado o "L" de pedra se estende a partir da quina (2 tiles)
const TINTA = '#1c1326';

// um número fixo por telha (a arte sai sempre igual): decide se ela é um pouco mais clara ou mais escura
const acaso = (a, b, c) => { let h = (a * 73856093) ^ (b * 19349663) ^ (c * 83492791); h = (h ^ (h >>> 13)) >>> 0; return h % 7; };

// telhas de uma água: fiadas de 5 px paralelas ao beiral, com emendas desencontradas
function telha(t, x, y, u, v, c, agua) {
  const fila = Math.floor(v / 5), na = v % 5, desloc = (u + (fila % 2) * 5);
  const sorteio = acaso(fila, Math.floor(desloc / 10), agua);
  const meio = sorteio === 0 ? c.luz : sorteio === 1 ? c.sombra : c.meio;      // uma telha aqui e ali destoa, como telha de verdade
  let cor = meio;
  if (na === 0) cor = c.sombra;                       // borda de baixo da telha (do lado do beiral)
  else if (na === 4) cor = c.luz;                      // fio de luz na borda de cima
  else if (desloc % 10 === 0) cor = c.sombra;          // emenda entre telhas
  else if (desloc % 10 === 1 && na === 3) cor = c.luz;
  t.p(x, y, cor);
}

function paletaDe(time) {
  const T = PALETA[time];
  return {
    N: { luz: T[0], meio: misturar(T[0], T[1], 0.55), sombra: T[2] },
    W: { luz: misturar(T[0], T[1], 0.3), meio: misturar(T[1], T[0], 0.25), sombra: T[2] },
    E: { luz: T[1], meio: misturar(T[1], T[2], 0.45), sombra: T[3] },
    S: { luz: misturar(T[1], T[2], 0.3), meio: T[2], sombra: T[3] },
  };
}

function aguas(t, time) {
  const P = paletaDe(time), min = BEIRAL, max = N - BEIRAL - 1, c = (N - 1) / 2;
  for (let y = min; y <= max; y++) for (let x = min; x <= max; x++) {
    const dx = x - c, dy = y - c;
    if (Math.abs(dy) >= Math.abs(dx)) {
      if (dy < 0) telha(t, x, y, x, y - min, P.N, 0); else telha(t, x, y, x, max - y, P.S, 1);
    } else if (dx < 0) telha(t, x, y, y, x - min, P.W, 2); else telha(t, x, y, y, max - x, P.E, 3);
  }
  // as quatro arestas (rincões) do telhado, da quina até a cumeeira
  const T = PALETA[time];
  for (let i = min; i <= max; i++) {
    const j = N - 1 - i, tons = [T[0], T[1], T[2], T[1]];
    for (const [x, y, k] of [[i, i, 0], [j, i, 1], [j, j, 2], [i, j, 3]]) {
      const dx = x - c, dy = y - c;
      if (Math.abs(Math.abs(dx) - Math.abs(dy)) < 1.5) { t.p(x, y, tons[k]); t.p(x + (k === 1 || k === 2 ? -1 : 1), y, misturar(tons[k], TINTA, 0.25)); }
    }
  }
}

// beiral de madeira escura com as pontas das vigas aparecendo
function beiral(t, time) {
  const T = PALETA[time];
  const fundo = misturar(T[3], TINTA, 0.35), lume = misturar(T[2], T[0], 0.2);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const borda = Math.min(x, y, N - 1 - x, N - 1 - y);
    if (borda >= BEIRAL) continue;
    t.p(x, y, borda === 0 ? TINTA : borda === 1 ? (x + y < N ? lume : T[2]) : borda === BEIRAL - 1 ? T[3] : fundo);
  }
  // pontas das vigas a cada 12 px, em cima e embaixo, esquerda e direita
  const viga = PALETA.madeira;
  for (let k = 8; k < N - 8; k += 12) {
    for (const [x, y] of [[k, 2], [k, N - 5], [2, k], [N - 5, k]]) {
      t.r(x, y, 3, 3, viga[2]); t.r(x, y, 3, 1, viga[0]); t.p(x + 1, y + 1, viga[1]);
    }
  }
}

// os "L" de pedra das quinas: são os pilares que seguram o telhado
function pilares(t) {
  const P = PALETA.pedra;
  const bloco = (x, y, longe, horizontal) => {
    // um trecho de pedra de BEIRAL de largura e `longe` de comprimento
    for (let a = 0; a < longe; a++) for (let b = 0; b < BEIRAL + 2; b++) {
      const px = horizontal ? x + a : x + b, py = horizontal ? y + b : y + a;
      const junta = a % 8 === 0 || b === BEIRAL + 1;
      t.p(px, py, junta ? P[2] : b === 0 ? P[0] : P[1]);
    }
  };
  for (const [sx, sy] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) {
    const x0 = sx > 0 ? 0 : N - PILAR, y0 = sy > 0 ? 0 : N - PILAR;
    bloco(x0, sy > 0 ? 0 : N - BEIRAL - 2, PILAR, true);        // trecho horizontal junto à quina
    bloco(sx > 0 ? 0 : N - BEIRAL - 2, y0, PILAR, false);       // trecho vertical junto à quina
    // capitel: a ponta do pilar, um bloco mais alto e claro, com um rebite dourado
    const bx = sx > 0 ? 0 : N - 14, by = sy > 0 ? 0 : N - 14;
    t.r(bx, by, 14, 14, TINTA); t.r(bx + 1, by + 1, 12, 12, P[1]);
    t.r(bx + 1, by + 1, 12, 2, P[0]); t.r(bx + 1, by + 1, 2, 12, P[0]);
    t.r(bx + 1, by + 11, 12, 2, P[2]); t.r(bx + 11, by + 1, 2, 12, P[2]);
    t.r(bx + 5, by + 5, 4, 4, base('ouro')); t.r(bx + 5, by + 5, 4, 1, tom('ouro', 0)); t.r(bx + 6, by + 7, 2, 2, tom('ouro', 2));
  }
}

// esfera dourada no alto da cumeeira
function cumeeira(t) {
  const c = (N - 1) / 2, ouro = PALETA.ouro;
  t.e(c + 0.5, c + 1.5, 7.5, 7.5, 'rgba(20,10,30,0.4)');
  t.e(c + 0.5, c + 0.5, 6.5, 6.5, TINTA);
  t.e(c + 0.5, c + 0.5, 5.5, 5.5, ouro[2]);
  t.e(c, c, 4.5, 4.5, ouro[1]);
  t.e(c - 1, c - 1, 2.4, 2.4, ouro[0]);
  t.p(c - 2, c - 2, '#ffffff');
}

// o relevo da porta: um telhadinho de duas águas saindo do beiral, com a ponta da porta dourada e as
// lanternas acesas (de dentro da casa a porta aparece inteira)
function relevoDaPorta(t, time) {
  const T = PALETA[time], meio = Math.round((N - 1) / 2), x0 = N - 22, w = 22, h = 20, y0 = meio - h / 2;
  t.r(x0, y0, w, h, TINTA);
  const ouro = PALETA.ouro;
  t.r(x0 + 1, y0 + 1, w - 2, h - 2, ouro[1]);                      // moldura dourada
  // as duas águas do telhadinho, com fiadas na direção da cumeeira
  for (let y = y0 + 2; y < y0 + h - 2; y++) for (let x = x0 + 2; x < x0 + w - 2; x++) {
    const cima = y < meio, d = cima ? meio - y : y - meio + 1;
    const fio = (x - x0) % 5 === 0;
    t.p(x, y, cima ? (fio ? T[1] : d > 6 ? T[0] : misturar(T[0], T[1], 0.5)) : (fio ? T[3] : d > 6 ? T[2] : misturar(T[2], T[3], 0.4)));
  }
  t.r(x0 + 2, meio - 1, w - 4, 2, ouro[0]);                          // cumeeira dourada
  t.r(x0 + 2, meio, w - 4, 1, ouro[2]);
  // a porta aparece na ponta do telhadinho, virada para fora
  t.r(x0 + w - 7, meio - 6, 5, 12, TINTA);
  t.r(x0 + w - 6, meio - 5, 3, 10, tom('couro', 1));
  t.r(x0 + w - 6, meio - 5, 1, 10, tom('couro', 0));
  t.r(x0 + w - 5, meio - 5, 1, 10, tom('couro', 3));
  t.r(x0 + w - 6, meio - 6, 3, 1, ouro[0]);
  t.p(x0 + w - 4, meio, ouro[0]);
  // lanternas acesas nas duas pontas da cumeeira
  for (const ly of [y0 + 1, y0 + h - 3]) { t.r(x0 + w - 4, ly, 2, 2, tom('fogo', 0)); t.p(x0 + w - 4, ly, '#ffffff'); }
  // brilho quente no telhado em frente à porta
  for (let k = 1; k <= 5; k++) for (const dy of [-2, -1, 0, 1, 2]) {
    if (Math.abs(dy) > 3 - Math.floor(k / 2)) continue;
    t.p(x0 - k, meio + dy, `rgba(255,214,120,${0.36 - k * 0.055})`);
  }
}

function telhadoDireita(time) {
  const t = new Tela(N, N);
  aguas(t, time);
  beiral(t, time);
  pilares(t);
  cumeeira(t);
  relevoDaPorta(t, time);
  return t;
}

export default function () {
  return ['vermelho', 'azul'].map((time) => {
    const direita = telhadoDireita(time);
    return {
      nome: `construcoes/casa-${time}`,
      quadros: { 'telhado-direita': direita, 'telhado-esquerda': direita.espelhada() },
      ancora: { x: 0, y: 0 },
      colunas: 2,
      zoomPrevia: 4,
    };
  });
}
