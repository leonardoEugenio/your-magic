// =====================================================================
//  PLACAR (be44, segunda versão, pela imagem de referência do usuário).
//  hud/placar
//  - placa (176 x 56): a peça inteira, fixa. Barra de pedra roxa com rebites dourados nos cantos,
//    friso dourado com uma gema (meio vermelha, meio azul) no topo, estandarte vermelho e azul com
//    torre, as duas caixas dos números (moldura dourada, fundo do time), espadas cruzadas com louros
//    no meio e a plaquinha pendurada embaixo (onde vai o "Vence com N", em HTML).
//    Onde o HTML encaixa (px da arte): número vermelho em (42,16) 28x18, azul em (106,16) 28x18,
//    texto da plaquinha em (54,43) 68x10. Constantes em app/components/cave/score-board.tsx.
//  - digito-vermelho-N / digito-azul-N (12 x 17): dígitos claros, puxando para a cor do time.
//  - digito-N, mais, estrela: o "+1" dourado e o brilho da comemoração.
// =====================================================================
import { Tela, base, tom, TINTA } from '../../kit/pixel.mjs';

const W = 176;
const H = 56;
export const OURO = ['#fff2a4', '#f2c24a', '#c0802a', '#7a4a1c'];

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
  mais: ['.....', '..#..', '..#..', '#####', '..#..', '..#..', '.....'],
};

// Glifo 5 x 7 em traço de 2 px, com contorno de tinta e sombra embaixo.
// `tons`: 14 cores, uma por linha de pixel, de cima para baixo.
function glifo(linhas, tons, sombra) {
  const t = new Tela(12, 17);
  const cheio = (gx, gy) => linhas[gy]?.[gx] === '#';
  const pinta = (dx, dy, cor) => {
    for (let gy = 0; gy < 7; gy++) for (let gx = 0; gx < 5; gx++) if (cheio(gx, gy)) t.r(1 + gx * 2 + dx, 1 + gy * 2 + dy, 2, 2, cor);
  };
  pinta(0, 2, sombra);
  for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [1, -1], [-1, 1], [1, 1]]) pinta(dx, dy, TINTA);
  for (let gy = 0; gy < 7; gy++) for (let gx = 0; gx < 5; gx++) if (cheio(gx, gy)) for (let py = 0; py < 2; py++) t.r(1 + gx * 2, 1 + gy * 2 + py, 2, 1, tons[gy * 2 + py]);
  return t;
}

// Dígito claro do time: branco em cima, a luz do time no meio, a base do time embaixo.
const tonsDoTime = (rampa) => [...Array(7).fill('#ffffff'), ...Array(3).fill(tom(rampa, 0)), ...Array(4).fill(base(rampa))];
const tonsOuro = [OURO[0], OURO[0], ...Array(6).fill(OURO[1]), ...Array(4).fill(OURO[2]), OURO[3], OURO[3]];

// Retângulo com os cantos chanfrados (corta `c` px em cada canto).
export function chanfrado(t, x, y, w, h, c, cor) {
  for (let i = 0; i < h; i++) {
    const corte = Math.max(0, c - i, c - (h - 1 - i));
    t.r(x + corte, y + i, w - 2 * corte, 1, cor);
  }
}

// Moldura de ouro chanfrada: contorno, ouro claro em cima/esquerda, escuro embaixo/direita, miolo.
export function molduraOuro(t, x, y, w, h, miolo, { c = 3, espessura = 2 } = {}) {
  chanfrado(t, x, y, w, h, c, TINTA);
  chanfrado(t, x + 1, y + 1, w - 2, h - 2, c, OURO[2]);
  chanfrado(t, x + 1, y + 1, w - 3, h - 3, c, OURO[0]);
  chanfrado(t, x + 2, y + 2, w - 4, h - 4, c - 1, OURO[1]);
  chanfrado(t, x + 1 + espessura, y + 1 + espessura, w - 2 - 2 * espessura, h - 2 - 2 * espessura, Math.max(0, c - 2), TINTA);
  chanfrado(t, x + 2 + espessura, y + 2 + espessura, w - 4 - 2 * espessura, h - 4 - 2 * espessura, Math.max(0, c - 2), miolo);
}

// Barra de pedra: lajes em cima e embaixo, pontas de pedra e o painel escuro no meio.
function barraDePedra(t) {
  const x = 7, y = 7, w = 162, h = 34;
  chanfrado(t, x, y, w, h, 4, TINTA);
  chanfrado(t, x + 1, y + 1, w - 2, h - 2, 3, base('pedra'));
  // Fileira de cima (luz) e de baixo (sombra).
  t.r(x + 4, y + 1, w - 8, 1, tom('pedra', 0));
  t.r(x + 1, y + 4, 1, h - 8, tom('pedra', 0));
  t.r(x + 4, y + h - 2, w - 8, 1, tom('pedra', 3));
  t.r(x + 2, y + h - 3, w - 4, 1, tom('pedra', 2));
  t.r(x + w - 2, y + 4, 1, h - 8, tom('pedra', 2));
  // Juntas das lajes, desencontradas em cima e embaixo.
  for (let jx = x + 18; jx < x + w - 6; jx += 22) t.r(jx, y + 1, 1, 5, tom('pedra', 3));
  for (let jx = x + 29; jx < x + w - 6; jx += 22) t.r(jx, y + h - 6, 1, 5, tom('pedra', 3));
  for (const jy of [y + 12, y + 22]) { t.r(x + 1, jy, 5, 1, tom('pedra', 3)); t.r(x + w - 6, jy, 5, 1, tom('pedra', 3)); }
  // Painel de dentro, afundado: sombra em cima e à esquerda, luz embaixo.
  t.r(x + 6, y + 6, w - 12, h - 12, tom('rocha', 1));
  t.r(x + 6, y + 6, w - 12, 1, tom('rocha', 3));
  t.r(x + 6, y + 6, 1, h - 12, tom('rocha', 3));
  t.r(x + 6, y + h - 7, w - 12, 1, tom('pedra', 3));
  // Pó de pedra fixo no painel.
  for (let i = 0; i < 30; i++) t.p(x + 9 + ((i * 37) % (w - 18)), y + 9 + ((i * 11) % (h - 18)), tom('rocha', 0));
}

// Rebite dourado de 7 x 7 no canto.
function rebite(t, x, y) {
  t.r(x, y, 7, 7, TINTA);
  t.r(x + 1, y + 1, 5, 5, OURO[1]);
  t.r(x + 1, y + 1, 5, 1, OURO[0]); t.r(x + 1, y + 1, 1, 5, OURO[0]);
  t.r(x + 1, y + 5, 5, 1, OURO[2]); t.r(x + 5, y + 1, 1, 5, OURO[2]);
  t.r(x + 3, y + 3, 1, 1, OURO[3]);
}

// Friso dourado no topo e a gema em losango no meio (metade vermelha, metade azul).
function frisoComGema(t) {
  t.r(58, 4, 60, 4, TINTA);
  t.r(59, 5, 58, 1, OURO[0]);
  t.r(59, 6, 58, 1, OURO[2]);
  const cx = 88, cy = 6;
  t.poli([[cx - 0.5, cy - 7], [cx + 8, cy + 1], [cx - 0.5, cy + 9], [cx - 9, cy + 1]], TINTA);
  t.poli([[cx - 0.5, cy - 6], [cx + 7, cy + 1], [cx - 0.5, cy + 8], [cx - 8, cy + 1]], OURO[1]);
  t.poli([[cx - 0.5, cy - 6], [cx - 0.5, cy + 1], [cx - 8, cy + 1]], OURO[0]);
  t.poli([[cx - 0.5, cy - 3], [cx + 4, cy + 1], [cx - 0.5, cy + 5], [cx - 5, cy + 1]], TINTA);
  t.poli([[cx - 0.5, cy - 2], [cx - 0.5, cy + 4], [cx - 4, cy + 1]], base('vermelho'));
  t.poli([[cx - 0.5, cy - 2], [cx + 3, cy + 1], [cx - 0.5, cy + 4]], base('azul'));
  t.p(cx - 2, cy, tom('vermelho', 0)); t.p(cx, cy, tom('azul', 0)); t.p(cx - 2, cy - 1, '#ffffff');
}

// Estandarte do time com a torre (o desenho da base), pendurado numa vara dourada.
function estandarte(t, x, rampa) {
  const T = (i) => tom(rampa, i);
  // Vara com as pontas.
  t.r(x - 2, 13, 25, 3, TINTA);
  t.r(x - 1, 14, 23, 1, OURO[1]);
  t.r(x - 3, 12, 3, 5, TINTA); t.r(x + 21, 12, 3, 5, TINTA);
  t.r(x - 2, 13, 1, 3, OURO[0]); t.r(x + 22, 13, 1, 3, OURO[2]);
  // Pano com as duas pontas embaixo.
  const pano = [[x + 1, 16], [x + 19, 16], [x + 19, 34], [x + 15, 37], [x + 10, 33], [x + 5, 37], [x + 1, 34]];
  t.poli(pano.map(([a, b]) => [a - 1, b]).concat(), TINTA);
  t.poli([[x, 15], [x + 20, 15], [x + 20, 35], [x + 15, 38.5], [x + 10, 34.5], [x + 5, 38.5], [x, 35]], TINTA);
  t.poli([[x + 1, 16], [x + 19, 16], [x + 19, 34], [x + 15, 37], [x + 10, 33], [x + 5, 37], [x + 1, 34]], base(rampa));
  t.r(x + 1, 16, 2, 18, T(0));
  t.r(x + 17, 16, 2, 18, T(2));
  t.r(x + 3, 16, 14, 1, T(2));
  // Torre: ameias, corpo e a porta.
  const tx = x + 5;
  t.r(tx, 20, 2, 2, T(0)); t.r(tx + 4, 20, 2, 2, T(0)); t.r(tx + 8, 20, 2, 2, T(0));
  t.r(tx, 22, 10, 2, T(0));
  t.r(tx + 1, 24, 8, 6, T(0));
  t.r(tx, 30, 10, 1, T(0));
  t.r(tx + 4, 26, 2, 4, T(2));
  t.r(tx + 1, 24, 8, 1, '#ffffff');
}

// Caixa de um número: moldura de ouro e o fundo escuro do time.
function caixa(t, x, rampa) {
  molduraOuro(t, x, 12, 34, 26, tom(rampa, 3), { c: 4 });
  t.r(x + 5, 15, 24, 1, tom('rocha', 3));
}

// Espada inclinada a 45° (de cima para baixo), lâmina de metal, guarda e punho dourados.
function espada(t, x0, y0, sentido) {
  for (let i = 0; i < 16; i++) {
    const x = x0 + i * sentido, y = y0 + i;
    t.r(x - 1, y - 1, 3, 3, TINTA);
  }
  for (let i = 0; i < 16; i++) {
    const x = x0 + i * sentido, y = y0 + i;
    t.p(x, y, i < 2 ? tom('metal', 0) : base('metal'));
    t.p(x + sentido, y, tom('metal', 2));
    t.p(x - sentido, y, tom('metal', 0));
  }
  // Guarda (perpendicular à lâmina), cabo e pomo.
  const gx = x0 + 14 * sentido, gy = y0 + 14;
  for (let k = -2; k <= 2; k++) { t.r(gx + k * sentido - 1, gy - k - 1, 3, 3, TINTA); }
  for (let k = -2; k <= 2; k++) { t.p(gx + k * sentido, gy - k, k < 0 ? OURO[0] : OURO[1]); t.p(gx + k * sentido, gy - k + 1, OURO[2]); }
  for (let i = 16; i < 20; i++) { t.r(x0 + i * sentido - 1, y0 + i - 1, 3, 3, TINTA); }
  for (let i = 16; i < 20; i++) t.p(x0 + i * sentido, y0 + i, base('couro'));
  t.r(x0 + 20 * sentido - 1, y0 + 19, 3, 3, TINTA);
  t.p(x0 + 20 * sentido, y0 + 20, OURO[1]);
}

// Ramo de louro dourado: um caule curvo subindo pela lateral das espadas, com folhas para fora
// (sentido 1 = ramo da esquerda, folhas para a esquerda; -1 = da direita).
function louro(t, x, sentido) {
  const caule = [[0, 35], [0, 34], [0, 33], [-1, 32], [-1, 31], [-1, 30], [-1, 29], [-1, 28], [-1, 27], [0, 26], [0, 25], [0, 24], [1, 23], [1, 22], [2, 21]];
  const pos = caule.map(([dx, y]) => [x - dx * sentido, y]);
  for (const [cx, y] of pos) t.r(cx - 1, y - 1, 3, 3, TINTA);
  // Folhas: um par a cada 3 px, a de fora maior.
  const folhas = [];
  for (let k = 1; k < pos.length; k += 3) {
    const [cx, y] = pos[k];
    folhas.push([cx - 2 * sentido, y - 1], [cx - 3 * sentido, y - 2], [cx + sentido, y - 2]);
  }
  for (const [fx, fy] of folhas) t.r(fx - 1, fy - 1, 3, 3, TINTA);
  for (const [cx, y] of pos) t.p(cx, y, OURO[2]);
  for (let k = 1; k < pos.length; k += 3) {
    const [cx, y] = pos[k];
    t.p(cx - 1 * sentido, y - 1, OURO[1]); t.p(cx - 2 * sentido, y - 1, OURO[1]); t.p(cx - 3 * sentido, y - 2, OURO[0]);
    t.p(cx + sentido, y - 2, OURO[0]);
  }
}

// Plaquinha pendurada por duas correntes douradas.
function plaquinha(t) {
  for (const cx of [56, 120]) { t.r(cx - 1, 40, 3, 3, TINTA); t.r(cx, 40, 1, 3, OURO[1]); }
  molduraOuro(t, 44, 41, 88, 14, base('chao'), { c: 3, espessura: 1 });
  t.r(48, 44, 80, 1, tom('chao', 3));
  for (const cx of [50, 126]) {
    t.poli([[cx - 0.5, 44], [cx + 3, 48], [cx - 0.5, 52], [cx - 4, 48]], TINTA);
    t.poli([[cx - 0.5, 45], [cx + 2, 48], [cx - 0.5, 51], [cx - 3, 48]], OURO[1]);
    t.p(cx - 1, 47, tom('magia', 0)); t.p(cx - 1, 48, tom('magia', 1)); t.p(cx, 48, tom('magia', 2));
  }
}

function placa() {
  const t = new Tela(W, H);
  plaquinha(t);
  barraDePedra(t);
  for (const [x, y] of [[3, 3], [166, 3], [3, 37], [166, 37]]) rebite(t, x, y);
  frisoComGema(t);
  estandarte(t, 14, 'vermelho');
  estandarte(t, 142, 'azul');
  caixa(t, 38, 'vermelho');
  caixa(t, 104, 'azul');
  // Escudo escuro atrás das espadas, louros e as espadas cruzadas.
  chanfrado(t, 80, 15, 16, 18, 4, tom('rocha', 2));
  louro(t, 76, 1);
  louro(t, 99, -1);
  espada(t, 79, 12, 1);
  espada(t, 96, 12, -1);
  return t;
}

// Brilho de 4 pontas da comemoração (é luz: sem contorno).
function estrela() {
  const t = new Tela(11, 11);
  t.r(5, 0, 1, 11, tom('fogo', 1)); t.r(0, 5, 11, 1, tom('fogo', 1));
  t.r(5, 2, 1, 7, tom('fogo', 0)); t.r(2, 5, 7, 1, tom('fogo', 0));
  t.r(4, 4, 3, 3, tom('fogo', 0)); t.p(5, 5, '#ffffff');
  return t;
}

export default function () {
  const quadros = { placa: placa() };
  for (let n = 0; n <= 9; n++) quadros[`digito-vermelho-${n}`] = glifo(GLIFOS[n], tonsDoTime('vermelho'), tom('vermelho', 3));
  for (let n = 0; n <= 9; n++) quadros[`digito-azul-${n}`] = glifo(GLIFOS[n], tonsDoTime('azul'), tom('azul', 3));
  quadros['digito-1'] = glifo(GLIFOS[1], tonsOuro, tom('rocha', 3));
  quadros.mais = glifo(GLIFOS.mais, tonsOuro, tom('rocha', 3));
  quadros.estrela = estrela();
  return [{ nome: 'hud/placar', quadros, colunas: 6, zoomPrevia: 5 }];
}
