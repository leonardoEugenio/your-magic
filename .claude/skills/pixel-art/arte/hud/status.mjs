// =====================================================================
//  BARRAS DE STATUS (be23): vida e munição em cima da barra de armas.
//  Quadros de 16 x 16 (a barra tem 16 px de altura; o vão de dentro vai do y 4 ao y 11):
//  - moldura-esq / moldura-meio / moldura-dir: a moldura em 3 partes. As pontas têm 6 px de
//    largura (não esticam); o meio é IGUAL em toda a largura (o jogo estica).
//  - vida / municao: o preenchimento do vão (8 px de altura, no y 4), IGUAL em toda a largura:
//    vermelho de coração e dourado de munição, com brilho em cima e sombra embaixo.
//  - coracao / municao-icone: os ícones de 16 x 16 ao lado de cada barra.
// =====================================================================
import { Tela, sprite, base, tom, TINTA } from '../../kit/pixel.mjs';

const S = 16;
const PONTA = 6;
const VAO = { y: 4, h: 8 };
const BORDA = tom('pedra', 0);
const BORDA_ESCURA = tom('pedra', 2);
const FUNDO = tom('rocha', 2);

// Coluna da moldura de cima a baixo: contorno, borda clara, vão escuro, borda escura, contorno.
function colunaMoldura(t, x) {
  t.p(x, 2, TINTA);
  t.p(x, 3, BORDA);
  t.r(x, VAO.y, 1, VAO.h, FUNDO);
  t.p(x, 12, BORDA_ESCURA);
  t.p(x, 13, TINTA);
}

function molduraMeio() {
  const t = new Tela(S, S);
  for (let x = 0; x < S; x++) colunaMoldura(t, x);
  return t;
}

// Ponta arredondada: a coluna de fora é só o contorno; a seguinte fecha a borda.
function molduraPonta(espelhar) {
  const t = new Tela(PONTA, S);
  for (let x = 2; x < PONTA; x++) colunaMoldura(t, x);
  t.r(0, 4, 1, 8, TINTA);
  t.p(1, 3, TINTA); t.p(1, 12, TINTA);
  t.r(1, 4, 1, 8, BORDA);
  t.p(1, 11, BORDA_ESCURA);
  return espelhar ? t.espelhada() : t;
}

// Preenchimento do vão: linhas de cima para baixo (brilho, base, sombra).
function preenchimento(rampa) {
  const t = new Tela(S, S);
  const linhas = [tom(rampa, 0), tom(rampa, 0), base(rampa), base(rampa), base(rampa), tom(rampa, 2), tom(rampa, 2), tom(rampa, 3)];
  linhas.forEach((c, i) => t.r(0, VAO.y + i, S, 1, c));
  return t;
}

const coracao = () => sprite(S, S, (t) => {
  t.e(5, 6, 3.6, 3.4, base('vermelho')); t.e(11, 6, 3.6, 3.4, base('vermelho'));
  t.poli([[1.6, 7], [14.4, 7], [8, 14]], base('vermelho'));
}, { depois: (t) => { t.p(4, 4, '#ffffff'); t.p(3, 5, '#ffffff'); } });

// Ícone de munição: duas balas em pé, latão com ponta de cobre.
const municaoIcone = () => sprite(S, S, (t) => {
  for (const x of [4, 9]) {
    t.r(x, 7, 3, 7, base('ouro'));          // cápsula
    t.e(x + 1.5, 6, 1.5, 2.5, base('laranja')); // ponta
    t.r(x, 12, 3, 1, tom('ouro', 2));       // aro
  }
}, { depois: (t) => { t.p(4, 8, '#ffffff'); t.p(9, 8, '#ffffff'); } });

export default function () {
  const quadros = {
    'moldura-esq': molduraPonta(false),
    'moldura-meio': molduraMeio(),
    'moldura-dir': molduraPonta(true),
    vida: preenchimento('vermelho'),
    municao: preenchimento('ouro'),
    coracao: coracao(),
    'municao-icone': municaoIcone(),
  };
  return [{ nome: 'hud/status', quadros, ancora: { x: 0.5, y: 0.5 }, colunas: 4, zoomPrevia: 10 }];
}
