// =====================================================================
//  PROJÉTEIS (be22): flecha do Arco, bala da Pistola e tiro genérico (armas sem desenho próprio).
//  Quadros de 16 x 8 apontando pra DIREITA (o jogo gira pra direção do voo), âncora no centro.
//  2 quadros cada, em loop a 12 fps. Uma linha da folha por projétil (colunas: 2).
//  A flecha é objeto (contorno e volume); bala e tiro são luz (sem contorno, tons à mão).
// =====================================================================
import { Tela, sprite, base, tom } from '../../kit/pixel.mjs';

const W = 16, H = 8;

// Flecha: haste de madeira, ponta de metal, penas vermelhas. O quadro 1 balança as penas
// e deixa um risco de vento atrás.
const flecha = (q) => sprite(W, H, (t) => {
  t.r(3, 4, 9, 1, base('madeira'));                                  // haste fina
  t.poli([[10, 1.5], [15.5, 4.5], [10, 7.5]], base('metal'));       // ponta em triângulo
  const abre = q ? 1 : 0;                                            // as penas abrem e fecham
  t.poli([[1, 2 - abre], [3, 2 - abre], [6, 4], [4, 4]], base('vermelho'));   // pena de cima
  t.poli([[1, 7 + abre], [3, 7 + abre], [6, 5], [4, 5]], base('vermelho'));   // pena de baixo
}, { depois: (t) => {
  t.p(11, 3, '#ffffff');                                              // brilho da ponta
  if (q) { t.p(0, 4, tom('tecidoBranco', 2)); }                       // risco de vento
} });

// Bala: miolo branco, cabeça de fogo e rastro que esfria pra trás. O quadro 1 estica o rastro e solta faísca.
function bala(q) {
  const t = new Tela(W, H);
  const len = q ? 9 : 7;
  for (let i = 0; i < len; i++) {
    const x = 12 - i;
    const c = i < 2 ? tom('fogo', 1) : i < 5 ? tom('fogo', 2) : tom('fogo', 3);
    t.p(x, 3, c); t.p(x, 4, c);
    if (i < 3) { t.p(x, 2, tom('fogo', 2)); t.p(x, 5, tom('fogo', 2)); }
  }
  t.r(12, 2, 2, 4, tom('fogo', 1));                                   // cabeça
  t.r(13, 3, 2, 2, tom('fogo', 0));
  t.p(14, 3, '#ffffff'); t.p(14, 4, '#ffffff');
  if (q) { t.p(5, 1, tom('fogo', 1)); t.p(7, 6, tom('fogo', 2)); }
  else { t.p(8, 1, tom('fogo', 2)); }
  return t;
}

// Tiro genérico: bola de magia com anéis escurecendo pra fora e 3 faíscas que giram entre os quadros.
function tiro(q) {
  const t = new Tela(W, H);
  t.r(4, 3, 5, 2, tom('magia', 3));                                   // rastro
  t.r(6, 3, 4, 2, tom('magia', 2));
  t.e(11, 4, 3.4, 3.4, tom('magia', 2));
  t.e(11, 4, 2.4, 2.4, tom('magia', 1));
  t.e(11, 4, 1.2, 1.2, tom('magia', 0));
  const faiscas = q ? [[8, 0], [15, 2], [9, 7]] : [[13, 0], [15, 6], [7, 1]];
  for (const [x, y] of faiscas) t.p(x, y, tom('magia', 0));
  return t;
}

export default function () {
  const quadros = {
    'flecha-0': flecha(0), 'flecha-1': flecha(1),
    'bala-0': bala(0), 'bala-1': bala(1),
    'tiro-0': tiro(0), 'tiro-1': tiro(1),
  };
  const animacoes = { flecha: ['flecha-0', 'flecha-1'], bala: ['bala-0', 'bala-1'], tiro: ['tiro-0', 'tiro-1'] };
  return [{ nome: 'efeitos/projeteis', quadros, animacoes, ancora: { x: 0.5, y: 0.5 }, colunas: 2, zoomPrevia: 12, fps: 12 }];
}
