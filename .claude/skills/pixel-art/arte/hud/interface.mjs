// =====================================================================
//  INTERFACE (be44): placar das bandeiras, balão de ajuda, roda de construção e ícones do topo.
//  Mesma pedra roxa da moldura das barras (hud/status) e da caverna.
//
//  O placar (hud/placar) mora em placar.mjs. A moldura em 3 partes daqui serve ao balão.
//  hud/balao      balao-esq / balao-meio / balao-dir (pergaminho de 20 px de altura), balao-rabo (a ponta
//                 que aponta para baixo, encaixa 1 px por cima da borda de baixo) e tecla (tecla em branco:
//                 a letra vai por cima, em HTML).
//  hud/roda       roda: o disco de pedra do menu de construção (120 x 120).
//  hud/construcao slot, slot-ativo (moldura dourada), centro (botão vermelho com o X que fecha).
//  O topo (hud/topo) mora em topo.mjs.
// =====================================================================
import { Tela, sprite, base, tom, TINTA } from '../../kit/pixel.mjs';

// ---------------------------------------------------------------------
//  Moldura em 3 partes (placa do placar e balão): coluna por coluna, de cima a baixo.
// ---------------------------------------------------------------------
function placaColuna(t, x, h, { luz, borda, sombra, funda, miolo }) {
  t.p(x, 0, TINTA);
  t.p(x, 1, luz);
  t.p(x, 2, borda);
  t.r(x, 3, 1, h - 6, miolo);
  t.p(x, h - 3, sombra);
  t.p(x, h - 2, funda);
  t.p(x, h - 1, TINTA);
}

function placaMeio(h, cores) {
  const t = new Tela(16, h);
  for (let x = 0; x < 16; x++) placaColuna(t, x, h, cores);
  return t;
}

// Ponta arredondada: canto de 2 px cortado, borda clara à esquerda (a luz vem de cima à esquerda).
function placaPonta(h, cores, espelhar) {
  const t = new Tela(6, h);
  for (let x = 3; x < 6; x++) placaColuna(t, x, h, cores);
  t.p(2, 1, TINTA); t.p(1, 2, TINTA); t.r(0, 3, 1, h - 6, TINTA); t.p(1, h - 3, TINTA); t.p(2, h - 2, TINTA);
  t.p(2, 2, cores.luz); t.r(1, 3, 1, h - 6, cores.luz); t.p(2, h - 3, cores.sombra);
  t.r(2, 3, 1, h - 6, cores.borda);
  t.p(3, 2, cores.borda);
  return espelhar ? t.espelhada() : t;
}

const PEDRA = { luz: tom('pedra', 0), borda: base('pedra'), sombra: tom('pedra', 2), funda: tom('pedra', 3), miolo: tom('rocha', 1) };
const PERGAMINHO = { luz: tom('osso', 0), borda: tom('osso', 0), sombra: tom('osso', 2), funda: tom('osso', 3), miolo: base('osso') };

// ---------------------------------------------------------------------
//  Dígitos: fonte 5 x 7 em traço de 2 px, dourada com luz em cima e sombra embaixo, contorno de tinta.
// ---------------------------------------------------------------------
const GLIFOS = {
  0: ['.###.', '#...#', '#...#', '#...#', '#...#', '#...#', '.###.'],
  1: ['..#..', '.##..', '..#..', '..#..', '..#..', '..#..', '.###.'],
  2: ['.###.', '#...#', '....#', '...#.', '..#..', '.#...', '#####'],
  3: ['####.', '....#', '....#', '.###.', '....#', '....#', '####.'],
  4: ['...#.', '..##.', '.#.#.', '#..#.', '#####', '...#.', '...#.'],
  5: ['#####', '#....', '####.', '....#', '....#', '#...#', '.###.'],
  6: ['.###.', '#....', '#....', '####.', '#...#', '#...#', '.###.'],
  7: ['#####', '....#', '...#.', '..#..', '.#...', '.#...', '.#...'],
  8: ['.###.', '#...#', '#...#', '.###.', '#...#', '#...#', '.###.'],
  9: ['.###.', '#...#', '#...#', '.####', '....#', '....#', '.###.'],
  vezes: ['.....', '.....', '#...#', '.#.#.', '..#..', '.#.#.', '#...#'],
  mais: ['.....', '..#..', '..#..', '#####', '..#..', '..#..', '.....'],
};

// Cada pixel do glifo vira 2 x 2; contorno de 1 px em volta e sombra de 1 px embaixo.
function glifo(linhas, rampa = 'ouro') {
  const t = new Tela(12, 17);
  const cheio = (gx, gy) => linhas[gy]?.[gx] === '#';
  const tons = [tom(rampa, 0), tom(rampa, 0), base(rampa), base(rampa), base(rampa), base(rampa), base(rampa), base(rampa), tom(rampa, 2), tom(rampa, 2), tom(rampa, 2), tom(rampa, 2), tom(rampa, 3), tom(rampa, 3)];
  const pinta = (dx, dy, cor) => {
    for (let gy = 0; gy < 7; gy++) for (let gx = 0; gx < 5; gx++) if (cheio(gx, gy)) t.r(1 + gx * 2 + dx, 1 + gy * 2 + dy, 2, 2, cor);
  };
  // Contorno: o glifo deslocado nas 8 direções, em tinta; a sombra, 1 px mais embaixo.
  pinta(0, 2, tom('rocha', 3));
  for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [1, -1], [-1, 1], [1, 1]]) pinta(dx, dy, TINTA);
  for (let gy = 0; gy < 7; gy++) for (let gx = 0; gx < 5; gx++) if (cheio(gx, gy)) for (let py = 0; py < 2; py++) t.r(1 + gx * 2, 1 + gy * 2 + py, 2, 1, tons[gy * 2 + py]);
  return t;
}

// Bandeirinha do time: mastro de madeira e o pano tremulando, na cor do time.
const bandeira = (rampa) => sprite(14, 16, (t) => {
  t.r(2, 1, 2, 14, base('madeira'));
  t.poli([[4, 2], [12, 3], [10, 6], [12, 9], [4, 9]], base(rampa));
}, { luz: 'cima-esq', depois: (t) => { t.p(2, 1, tom('ouro', 0)); t.p(5, 3, tom(rampa, 0)); t.p(6, 3, tom(rampa, 0)); } });

// Brilho de 4 pontas da comemoração (é luz: sem contorno).
function estrela() {
  const t = new Tela(11, 11);
  t.r(5, 0, 1, 11, tom('fogo', 1)); t.r(0, 5, 11, 1, tom('fogo', 1));
  t.r(5, 2, 1, 7, tom('fogo', 0)); t.r(2, 5, 7, 1, tom('fogo', 0));
  t.r(4, 4, 3, 3, tom('fogo', 0)); t.p(5, 5, '#ffffff');
  return t;
}

// ---------------------------------------------------------------------
//  Balão de ajuda
// ---------------------------------------------------------------------
function balaoRabo() {
  const t = new Tela(10, 7);
  // Linha de cima: miolo do pergaminho (cobre a borda de baixo do balão onde o rabo sai).
  t.r(1, 0, 8, 1, base('osso'));
  t.p(0, 0, TINTA); t.p(9, 0, TINTA);
  for (let y = 1; y < 6; y++) {
    const de = 1 + y, ate = 8 - y;
    if (de > ate) break;
    t.r(de, y, ate - de + 1, 1, y < 3 ? base('osso') : tom('osso', 2));
    t.p(de - 1, y, TINTA); t.p(ate + 1, y, TINTA);
  }
  t.p(4, 5, TINTA); t.p(5, 5, TINTA);
  return t;
}

// Tecla em pé: tampo dourado e a frente mais escura (a letra vai por cima em HTML).
const tecla = () => sprite(16, 16, (t) => {
  t.r(1, 1, 14, 14, tom('ouro', 2));
  t.r(1, 1, 14, 11, base('ouro'));
}, { sombrear: false, depois: (t) => {
  for (let x = 1; x < 15; x++) { t.p(x, 0, TINTA); t.p(x, 15, TINTA); }
  for (let y = 1; y < 15; y++) { t.p(0, y, TINTA); t.p(15, y, TINTA); }
  t.r(2, 1, 12, 1, tom('ouro', 0)); t.r(1, 2, 1, 9, tom('ouro', 0));
  t.r(1, 12, 14, 1, tom('ouro', 3)); t.r(14, 2, 1, 10, tom('ouro', 2));
} });

// ---------------------------------------------------------------------
//  Roda de construção
// ---------------------------------------------------------------------
function roda() {
  const t = new Tela(120, 120);
  const c = 60;
  t.e(c, c, 59.5, 59.5, TINTA);
  t.e(c, c, 58.5, 58.5, tom('pedra', 3));
  t.e(c - 0.5, c - 0.5, 57.5, 57.5, base('pedra'));
  t.e(c - 1, c - 1, 56, 56, tom('pedra', 0));
  t.e(c, c, 55.5, 55.5, base('pedra'));
  t.e(c, c, 52.5, 52.5, tom('pedra', 3));
  t.e(c, c, 51.5, 51.5, tom('rocha', 1));
  // Anel interno, onde o botão do meio encaixa.
  t.e(c, c, 21.5, 21.5, tom('pedra', 2));
  t.e(c, c, 20.5, 20.5, tom('rocha', 3));
  // Rebites dourados na borda, entre as peças.
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4 + Math.PI / 8;
    const x = Math.round(c + Math.cos(a) * 54 - 1), y = Math.round(c + Math.sin(a) * 54 - 1);
    t.r(x, y, 2, 2, base('ouro'));
    t.p(x, y, tom('ouro', 0));
    t.p(x + 1, y + 1, tom('ouro', 3));
  }
  // Pó de pedra no miolo (salpicado fixo, sem sorteio).
  for (let i = 0; i < 40; i++) {
    const a = i * 2.39996, r = 25 + ((i * 7) % 24);
    const x = Math.round(c + Math.cos(a) * r), y = Math.round(c + Math.sin(a) * r);
    if (t.ler(x, y)[0] === parseInt(tom('rocha', 1).slice(1, 3), 16)) t.p(x, y, tom('rocha', 0));
  }
  return t;
}

// Casa de uma peça na roda: pedra com a borda clara em cima à esquerda (ou dourada quando escolhida).
function slot(rampa) {
  const t = new Tela(28, 28);
  t.r(2, 0, 24, 28, TINTA); t.r(0, 2, 28, 24, TINTA); t.r(1, 1, 26, 26, TINTA);
  t.r(2, 1, 24, 26, tom(rampa, 2)); t.r(1, 2, 26, 24, tom(rampa, 2));
  t.r(2, 1, 24, 1, tom(rampa, 0)); t.r(1, 2, 1, 23, tom(rampa, 0));
  t.r(2, 2, 24, 24, base(rampa));
  t.r(4, 4, 20, 20, tom(rampa === 'ouro' ? 'rocha' : 'rocha', 3));
  t.r(5, 5, 18, 18, tom('rocha', 1));
  t.r(5, 5, 18, 1, tom('rocha', 3));
  return t;
}

// Botão do meio: disco vermelho com um X claro (fecha o modo construção).
const centro = () => {
  const t = sprite(36, 36, (k) => k.e(18, 18, 16, 16, base('vermelho')), { luz: 'cima-esq', pontilhado: true });
  t.e(16, 15, 9, 7, tom('vermelho', 0));
  t.e(18, 18, 11, 11, base('vermelho'));
  for (let i = -6; i <= 6; i++) {
    t.r(18 + i - 1, 18 + i - 1, 3, 3, TINTA);
    t.r(18 + i - 1, 18 - i - 1, 3, 3, TINTA);
  }
  for (let i = -5; i <= 5; i++) {
    t.r(18 + i - 1, 18 + i - 1, 2, 2, tom('tecidoBranco', 0));
    t.r(18 + i - 1, 18 - i - 1, 2, 2, tom('tecidoBranco', 0));
  }
  return t;
};

// Torreta da roda de construção (be44): a base sozinha parecia uma caixa. Aqui ela aparece inteira, em 3/4:
// pé de aço em cruz, corpo com a faixa do time, cúpula escura e o cano duplo apontando para a direita e um
// pouco para cima, com a caixa de munição ao lado.
const torretaIcone = (time) => sprite(16, 16, (t) => {
  t.r(2, 13, 12, 2, base('metal'));                        // pé (base em cruz, de frente)
  t.r(4, 12, 8, 1, base('metal'));
  t.r(3, 9, 10, 3, base(time));                            // corpo com a cor do time
  t.e(7, 6.5, 4, 3.5, base('calca'));                      // cúpula
  t.r(10, 5, 4, 3, base('metal'));                         // cano grosso
  t.r(13, 4, 2, 5, base('metal'));                         // luva da boca
}, { luz: 'cima-esq', tintaContorno: '#10161d', depois: (t) => {
  t.r(2, 13, 12, 1, tom('metal', 0));                      // luz no pé
  t.r(3, 9, 10, 1, tom(time, 0));                          // luz no corpo
  t.r(4, 11, 2, 1, tom('couro', 1)); t.r(10, 11, 2, 1, tom('couro', 1));   // parafusos de bronze
  t.r(10, 5, 3, 1, tom('metal', 0)); t.p(13, 4, tom('metal', 0));          // brilho no cano
  t.p(14, 6, TINTA);                                       // boca escura
  t.r(5, 4, 2, 1, tom('calca', 0)); t.p(4, 5, tom('calca', 0));            // reflexo na cúpula
  t.r(7, 6, 2, 2, tom('metal', 1));                        // eixo do cano
} });

export default function () {
  const balao = {
    'balao-esq': placaPonta(20, PERGAMINHO, false),
    'balao-meio': placaMeio(20, PERGAMINHO),
    'balao-dir': placaPonta(20, PERGAMINHO, true),
    'balao-rabo': balaoRabo(),
    tecla: tecla(),
  };
  return [
    { nome: 'hud/balao', quadros: balao, colunas: 5, zoomPrevia: 8 },
    { nome: 'hud/roda', quadros: { roda: roda() }, colunas: 1, zoomPrevia: 4 },
    { nome: 'hud/construcao', quadros: { slot: slot('pedra'), 'slot-ativo': slot('ouro'), centro: centro(), 'torreta-vermelho': torretaIcone('vermelho'), 'torreta-azul': torretaIcone('azul') }, colunas: 5, zoomPrevia: 6 },
  ];
}
