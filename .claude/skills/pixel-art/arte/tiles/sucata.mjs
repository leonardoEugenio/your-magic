// =====================================================================
//  FERRO-VELHO ao redor da mineradora (16 x 16). Piso de chapas de aço com rebites e ferrugem, enfeites do chão
//  (transparentes, sobre o piso) e obstáculos de sucata (transparentes, com contorno) que têm colisão no jogo.
//    sucata-chao-0..3   piso            sucata-deco-0..5   enfeites do chão
//    sucata-obs-0..3    pilha, carcaça de carro, pneus, barris
//    sucata-lampada-laranja, sucata-lampada-ciano   poste de luz (o brilho colorido é desenhado pelo jogo)
// =====================================================================
import { Tela, sprite, sorte, tom, base, novaRampa, TINTA } from '../../kit/pixel.mjs';

novaRampa('chapa', ['#85779c', '#5f5078', '#463a5c', '#2b2140']);       // aço opaco arroxeado, casa com a pedra da caverna
novaRampa('ferrugem', ['#a98a86', '#7a5f68', '#574450', '#35272f']);
novaRampa('oleo', ['#9a8cff', '#322e52', '#1e1c34', '#100e22']);
const S = 16;

// piso: 4 chapas de 8x8 com rebites, ferrugem e cascalho (as emendas ficam nas bordas do tile)
function chao(semente) {
  const t = new Tela(S, S), r = sorte(semente);
  t.r(0, 0, S, S, tom('chapa', 2));
  for (const [x, y] of [[0, 0], [8, 0], [0, 8], [8, 8]]) {
    t.r(x, y, 8, 1, tom('chapa', 1)); t.r(x, y, 1, 8, tom('chapa', 1));
    t.r(x + 7, y, 1, 8, tom('chapa', 3)); t.r(x, y + 7, 8, 1, tom('chapa', 3));
    for (const [dx, dy] of [[1, 1], [6, 1], [1, 6], [6, 6]]) t.p(x + dx, y + dy, tom('chapa', 0));
  }
  for (let i = 0; i < 3; i++) {
    const x = 2 + Math.floor(r() * 11), y = 2 + Math.floor(r() * 11);
    t.r(x, y, 3, 1, tom('ferrugem', 2)); t.r(x + 1, y + 1, 2, 1, tom('ferrugem', 1)); t.p(x, y + 1, tom('ferrugem', 3));
  }
  for (let i = 0; i < 7; i++) t.p(Math.floor(r() * S), Math.floor(r() * S), r() < 0.5 ? tom('chapa', 0) : tom('chapa', 3));
  return t;
}

// ---- enfeites do chão (fundo transparente)
const parafusos = () => { const t = new Tela(S, S); for (const [x, y] of [[3, 4], [10, 9], [6, 12]]) { t.r(x, y, 2, 2, tom('metal', 1)); t.p(x, y, tom('metal', 0)); t.r(x, y + 2, 2, 1, 'rgba(10,4,20,0.5)'); } return t; };
const oleo = () => { const t = new Tela(S, S); t.e(8, 9, 5.5, 3, 'rgba(14,10,28,0.85)'); t.e(7, 8, 3, 1.4, 'rgba(30,26,52,0.9)'); for (const [x, y] of [[5, 8], [6, 7], [9, 10], [10, 9]]) t.p(x, y, tom('oleo', 0)); return t; };
const engrenagem = () => sprite(S, S, (t) => {
  t.e(8, 9, 4, 4, base('metal'));
  for (const [x, y] of [[7, 4], [7, 13], [2, 8], [13, 8]]) t.r(x, y, 2, 2, base('metal'));
  t.e(8, 9, 1.6, 1.6, base('chapa'));
}, { luz: 'cima' });
const chapaDobrada = () => sprite(S, S, (t) => {
  t.poli([[3, 11], [11, 6], [14, 9], [6, 14]], base('chapa'));
  t.poli([[3, 11], [11, 6], [11, 7], [4, 12]], tom('chapa', 0));
  t.p(10, 9, tom('ferrugem', 1)); t.p(8, 11, tom('ferrugem', 2));
});
const lata = () => sprite(S, S, (t) => {
  t.r(5, 7, 4, 6, base('ferrugem')); t.r(5, 7, 4, 1, tom('metal', 0));
  t.r(10, 11, 4, 3, tom('ferrugem', 2)); t.r(10, 11, 4, 1, tom('metal', 0));
}, { luz: 'cima' });
const cabo = () => { const t = new Tela(S, S); [[2, 8], [3, 7], [4, 7], [5, 8], [6, 9], [7, 9], [8, 8], [9, 7], [10, 7], [11, 8], [12, 9], [13, 9]].forEach(([x, y]) => t.p(x, y, '#1c1626')); t.p(2, 8, tom('ferrugem', 1)); t.p(13, 9, tom('chapa', 0)); return t; };

// ---- obstáculos (colisão no jogo)
const pilha = () => sprite(S, S, (t) => {
  t.poli([[1, 14], [3, 8], [7, 4], [11, 6], [14, 10], [15, 14]], base('chapa'));
  t.poli([[2, 14], [5, 10], [9, 9], [12, 13], [13, 14]], base('ferrugem'));
  t.r(5, 6, 5, 1, tom('metal', 0)); t.linha(10, 5, 13, 2, base('metal'));
  t.r(3, 12, 3, 2, base('ferrugem'));
}, { pontilhado: true });
const carcaca = () => sprite(S, S, (t) => {
  t.r(1, 6, 14, 9, base('ferrugem'));
  t.r(3, 3, 10, 6, tom('ferrugem', 2));
  t.r(4, 4, 8, 3, base('magia'));
  t.r(1, 12, 14, 2, tom('ferrugem', 3));
  t.r(2, 14, 3, 1, base('rocha')); t.r(11, 14, 3, 1, base('rocha'));
}, { pontilhado: true });
const pneus = () => sprite(S, S, (t) => {
  for (const y of [11.5, 8, 4.5]) { t.e(8, y, 6.2, 3.2, base('rocha')); t.e(8, y, 2.4, 1.2, base('metal')); }
}, { luz: 'cima' });
const barris = () => sprite(S, S, (t) => {
  t.r(1, 6, 7, 9, base('ferrugem')); t.r(1, 8, 7, 1, tom('ferrugem', 3)); t.r(1, 12, 7, 1, tom('ferrugem', 3));
  t.r(8, 3, 7, 11, base('chapa')); t.r(8, 6, 7, 1, tom('chapa', 3)); t.r(10, 8, 3, 3, base('ferrugem'));
}, { pontilhado: true });

const lampada = (cor) => sprite(S, S, (t) => {
  t.r(7, 6, 2, 8, base('metal'));
  t.r(3, 13, 10, 2, base('chapa')); t.r(5, 11, 3, 2, base('ferrugem'));
  t.poli([[3, 6], [5, 2], [11, 2], [13, 6]], base('metal'));
  t.e(8, 5, 3.4, 1.8, base(cor));
}, { depois: (t) => { t.p(7, 4, '#ffffff'); t.p(8, 4, '#ffffff'); t.p(7, 5, tom(cor, 0)); } });

export const SUCATA = () => ({
  'sucata-chao-0': chao(101), 'sucata-chao-1': chao(113), 'sucata-chao-2': chao(127), 'sucata-chao-3': chao(139),
  'sucata-deco-0': parafusos(), 'sucata-deco-1': oleo(), 'sucata-deco-2': engrenagem(), 'sucata-deco-3': chapaDobrada(), 'sucata-deco-4': lata(), 'sucata-deco-5': cabo(),
  'sucata-obs-0': pilha(), 'sucata-obs-1': carcaca(), 'sucata-obs-2': pneus(), 'sucata-obs-3': barris(),
  'sucata-lampada-laranja': lampada('laranja'), 'sucata-lampada-ciano': lampada('magia'),
});

export default function () {
  return [{ nome: 'tiles/sucata', quadros: SUCATA(), ancora: { x: 0, y: 0 }, colunas: 8, zoomPrevia: 8 }];
}
export { TINTA };
