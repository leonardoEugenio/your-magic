// =====================================================================
//  TOPO DO JOGO (be44, pela imagem de referência do usuário): uma barra de pedra que corre a tela toda,
//  com um friso dourado embaixo, e as peças em cima dela (o placar fica no meio, em hud/placar).
//  hud/topo
//  - trilho (16 x 14): pedaço da barra de pedra com o friso dourado, IGUAL nas duas pontas (repete).
//  - losango (9 x 9): enfeite dourado com gema, preso no friso.
//  - pilula-esq / pilula-meio / pilula-dir (16 de altura): pílula de pedra (FPS e ping).
//  - pilula-ouro-esq / -meio / -dir: a mesma pílula com a moldura dourada (recursos).
//  - botao (24 x 24): moldura dourada quadrada do botão de menu; menu (três barras) por cima.
//  - menu (16 x 16) e fechar (12 x 12): os ícones.
// =====================================================================
import { Tela, sprite, base, tom, TINTA } from '../../kit/pixel.mjs';
import { OURO, molduraOuro } from './placar.mjs';

// Barra de pedra (linhas 0 a 9) e o friso dourado (10 a 13), repetível na horizontal.
function trilho() {
  const t = new Tela(16, 14);
  t.r(0, 0, 16, 1, TINTA);
  t.r(0, 1, 16, 1, tom('pedra', 0));
  t.r(0, 2, 16, 6, base('pedra'));
  t.r(0, 8, 16, 1, tom('pedra', 2));
  t.r(0, 9, 16, 1, TINTA);
  // Junta da laje e o pó de pedra.
  t.r(11, 2, 1, 6, tom('pedra', 3));
  t.p(12, 2, tom('pedra', 0));
  t.p(4, 5, tom('pedra', 2)); t.p(7, 3, tom('pedra', 0));
  // Friso dourado embaixo, separado por uma linha escura.
  t.r(0, 10, 16, 1, tom('rocha', 3));
  t.r(0, 11, 16, 1, OURO[0]);
  t.r(0, 12, 16, 1, OURO[2]);
  t.r(0, 13, 16, 1, TINTA);
  return t;
}

function losango() {
  const t = new Tela(9, 9);
  t.poli([[4.5, 0], [9, 4.5], [4.5, 9], [0, 4.5]], TINTA);
  t.poli([[4.5, 1], [8, 4.5], [4.5, 8], [1, 4.5]], OURO[1]);
  t.poli([[4.5, 1], [4.5, 4.5], [1, 4.5]], OURO[0]);
  t.r(4, 3, 1, 3, tom('magia', 1)); t.r(3, 4, 3, 1, tom('magia', 1)); t.p(4, 4, tom('magia', 0));
  return t;
}

// Pílula em 3 partes, 16 de altura: coluna por coluna (contorno, luz, borda, miolo, sombra, funda, contorno).
function coluna(t, x, c) {
  t.p(x, 0, TINTA); t.p(x, 1, c.luz); t.p(x, 2, c.borda);
  t.r(x, 3, 1, 10, c.miolo);
  t.p(x, 3, tom('rocha', 3));
  t.p(x, 13, c.sombra); t.p(x, 14, c.funda); t.p(x, 15, TINTA);
}
function pilulaMeio(c) { const t = new Tela(16, 16); for (let x = 0; x < 16; x++) coluna(t, x, c); return t; }
function pilulaPonta(c, espelhar) {
  const t = new Tela(6, 16);
  for (let x = 3; x < 6; x++) coluna(t, x, c);
  t.p(2, 1, TINTA); t.p(1, 2, TINTA); t.r(0, 3, 1, 10, TINTA); t.p(1, 13, TINTA); t.p(2, 14, TINTA);
  t.p(2, 2, c.luz); t.r(1, 3, 1, 10, c.luz); t.p(2, 13, c.sombra);
  t.r(2, 3, 1, 10, c.borda); t.p(3, 2, c.borda);
  return espelhar ? t.espelhada() : t;
}
const PEDRA = { luz: tom('pedra', 0), borda: base('pedra'), sombra: tom('pedra', 2), funda: tom('pedra', 3), miolo: tom('rocha', 1) };
const DOURADA = { luz: OURO[0], borda: OURO[1], sombra: OURO[2], funda: OURO[3], miolo: tom('rocha', 1) };

function botao() {
  const t = new Tela(24, 24);
  molduraOuro(t, 0, 0, 24, 24, tom('rocha', 1), { c: 4 });
  return t;
}

const menu = () => sprite(16, 16, (t) => {
  for (const y of [3, 7, 11]) t.r(2, y, 12, 2, base('metal'));
}, { luz: 'cima-esq', depois: (t) => { for (const y of [3, 7, 11]) t.r(2, y, 12, 1, tom('metal', 0)); } });

const fechar = () => sprite(12, 12, (t) => {
  for (let i = 0; i < 8; i++) { t.r(2 + i, 2 + i, 2, 2, base('pedra')); t.r(8 - i, 2 + i, 2, 2, base('pedra')); }
}, { luz: 'cima-esq' });

export default function () {
  const quadros = {
    trilho: trilho(),
    losango: losango(),
    'pilula-esq': pilulaPonta(PEDRA, false),
    'pilula-meio': pilulaMeio(PEDRA),
    'pilula-dir': pilulaPonta(PEDRA, true),
    'pilula-ouro-esq': pilulaPonta(DOURADA, false),
    'pilula-ouro-meio': pilulaMeio(DOURADA),
    'pilula-ouro-dir': pilulaPonta(DOURADA, true),
    botao: botao(),
    menu: menu(),
    fechar: fechar(),
  };
  return [{ nome: 'hud/topo', quadros, colunas: 6, zoomPrevia: 8 }];
}
