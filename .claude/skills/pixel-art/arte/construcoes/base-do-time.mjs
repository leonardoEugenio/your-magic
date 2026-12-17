// =====================================================================
//  CONSTRUÇÕES DO TIME (uma folha por time). Cabem num tile de 16 x 16 (âncora no canto de cima),
//  menos a bandeira, que é alta (16 x 24, âncora nos pés) e tremula (4 quadros).
//    muro, portao, parede-casa, porta (cada um e a versão -rachado/-rachada), escada, tapete, telhado,
//    bandeira-0..3 (animação "bandeira")
// =====================================================================
import { sprite, Tela, base, tom, TINTA, sombraChao, novaRampa, PALETA } from '../../kit/pixel.mjs';

novaRampa('barro', ['#e0b088', '#b8734f', '#7e4634', '#4a2832']);   // tijolo da casa

const S = 16;

// ---------------------------------------------------------------------
//  MURO e PORTÃO (mesma pedra, mesmo jeito de contar a história: topo de lajes com a faixa do time e,
//  embaixo, a face de tijolos de pedra). A luz vem de cima à esquerda. A pedra é cinza-arroxeada
//  para combinar com a caverna; a cor do time só aparece nos detalhes (faixa, brasão), pra se ler de longe.
// ---------------------------------------------------------------------
novaRampa('muralha', ['#d3cfe8', '#a8a2c4', '#7a7496', '#4c4866']);

// pontinhos fixos: a arte sai sempre igual
const pontos = (t, lista, c) => lista.forEach(([x, y]) => t.p(x, y, c));

// tijolos de pedra (3 fiadas de 2 px com junta de 1) entre x0 e x1, a partir de y0
function faceDeTijolos(t, x0, x1, y0, M) {
  t.r(x0, y0, x1 - x0 + 1, 9, M[3]);                                   // argamassa escura
  [[y0, 0], [y0 + 3, 1], [y0 + 6, 0]].forEach(([y, impar], r) => {
    for (let x = x0 - (impar ? 3 : 0); x <= x1; x += 7) {
      const a = Math.max(x, x0), b = Math.min(x + 5, x1);                  // cada tijolo: 6 de largura, 1 de junta
      if (b < a) continue;
      const escuro = (r * 5 + Math.floor(x / 7)) % 5 === 3;
      t.r(a, y, b - a + 1, 2, escuro ? M[3] : M[2]);
      t.r(a, y, b - a + 1, 1, escuro ? M[2] : M[1]);                       // fio de luz no alto do tijolo
    }
  });
}

// a lage de cima: lábio escuro na frente, emendas, e uma faixa na cor do time
function lajeDeCima(t, M, T, faixa) {
  t.r(0, 0, S, 6, M[1]);
  t.r(0, 0, S, 1, M[0]);                                               // luz na beirada de trás
  t.r(0, 5, S, 1, M[2]);                                               // lábio da frente
  for (const x of [5, 11]) t.r(x, 1, 1, 4, M[2]);                      // emendas das lajes
  pontos(t, [[2, 1], [8, 2], [13, 1]], M[0]);
  if (faixa) { t.r(0, 2, S, 2, T[1]); t.r(0, 2, S, 1, T[0]); t.r(0, 3, S, 1, T[2]); }
}

// contorno escuro do bloco inteiro (embaixo e dos lados), para ele se destacar do chão sem borda clara
function contorno(t, M) {
  t.r(S - 1, 1, 1, S - 1, M[3]);
  t.r(0, 1, 1, S - 1, M[2]);
  t.r(0, S - 1, S, 1, M[3]);
}

function muro(time, rachado) {
  const t = new Tela(S, S), M = PALETA.muralha, T = PALETA[time], g = PALETA.musgo;
  t.r(0, 6, S, 1, M[3]);                                               // sombra sob a laje
  lajeDeCima(t, M, T, true);
  faceDeTijolos(t, 0, S - 1, 7, M);
  // musgo no pé do muro
  pontos(t, [[2, 14], [2, 13], [3, 14], [11, 14], [12, 13], [12, 14]], g[2]);
  pontos(t, [[2, 14], [12, 14]], g[1]);
  contorno(t, M);
  if (rachado) {
    pontos(t, [[7, 2], [8, 3], [8, 4], [9, 5], [8, 6], [7, 7], [8, 8], [8, 9], [9, 10], [9, 11], [8, 12], [9, 13]], TINTA);
    pontos(t, [[7, 3], [9, 4], [7, 8]], M[3]);
    t.r(10, 9, 2, 2, M[3]); t.p(10, 9, TINTA);                           // um tijolo que saiu
  }
  return t;
}

// portão: um arco de pedra com duas folhas grandes de madeira, travessas em diagonal, tiras de ferro,
// rebites e argolas no meio. A faixa do time na verga é a mesma do muro. Tem que ser lido como "portão".
function portao(time, rachado) {
  const t = new Tela(S, S), M = PALETA.muralha, T = PALETA[time], m = PALETA.madeira, c = PALETA.couro, f = PALETA.metal;
  // verga de pedra (fina, para sobrar altura para as portas) com a faixa do time, e os pilares de tijolo
  t.r(0, 0, S, 4, M[1]); t.r(0, 0, S, 1, M[0]); t.r(0, 4, S, 1, M[2]); t.r(0, 5, S, 1, M[3]);
  for (const x of [5, 11]) t.r(x, 1, 1, 3, M[2]);
  t.r(0, 1, S, 2, T[1]); t.r(0, 1, S, 1, T[0]); t.r(0, 2, S, 1, T[2]);
  faceDeTijolos(t, 0, 1, 6, M); faceDeTijolos(t, 14, 15, 6, M);
  t.r(0, 15, 2, 1, M[3]); t.r(14, 15, 2, 1, M[3]);
  // o vão em arco: x 2..13, com o alto arredondado por pedras do arco
  t.r(2, 6, 12, 10, c[3]);
  t.r(2, 5, 12, 1, M[3]);
  [[2, 6, M[2]], [3, 6, M[1]], [4, 5, M[1]], [5, 5, M[2]], [10, 5, M[1]], [11, 5, M[2]], [12, 6, M[1]], [13, 6, M[2]]].forEach(([x, y, k]) => t.p(x, y, k));
  t.r(6, 5, 4, 1, M[3]);
  // duas folhas de madeira (x 2..7 e 8..13): cada tábua de 3 px tem luz, miolo e sombra
  const tabua = [m[0], m[1], m[2]];
  for (let i = 0; i < 6; i++) { t.r(2 + i, 6, 1, 9, tabua[i % 3]); t.r(13 - i, 6, 1, 9, tabua[(i + 2) % 3]); }
  t.r(2, 15, 12, 1, c[3]);                                                // soleira
  // a travessa em diagonal de cada folha (madeira escura), formando um "V" para o meio
  t.linha(2, 14, 7, 8, c[2]); t.linha(3, 14, 7, 9, c[2]);
  t.linha(13, 14, 8, 8, c[2]); t.linha(12, 14, 8, 9, c[2]);
  // fresta no meio entre as folhas
  t.r(7, 6, 2, 10, c[3]);
  // tiras de ferro (finas e escuras) e rebites
  for (const y of [8, 13]) {
    t.r(2, y, 5, 1, f[3]); t.r(9, y, 5, 1, f[3]);
    pontos(t, [[3, y], [6, y], [9, y], [12, y]], f[1]);
  }
  // argolas de ferro no meio
  for (const x of [6, 9]) { t.r(x, 10, 1, 2, f[3]); t.p(x, 10, f[1]); }
  contorno(t, M);
  t.r(2, 5, 12, 1, M[3]);
  if (rachado) {
    pontos(t, [[3, 7], [4, 8], [4, 9], [5, 10], [4, 11], [5, 12], [5, 14], [10, 7], [10, 8], [11, 9], [11, 11]], TINTA);
    pontos(t, [[3, 9], [5, 11], [10, 10]], c[3]);
    t.r(3, 14, 2, 1, c[3]);
  }
  return t;
}

const RACHA = (t, pts) => pts.forEach(([x, y]) => t.p(x, y, TINTA));

// parede da casa em 3/4: topo de barro com a faixa do time, face de tijolo
function paredeCasa(time, rachado) {
  return sprite(S, S, (t) => {
    t.r(1, 1, 14, 7, base('barro'));
    t.r(1, 1, 14, 2, base(time));
    t.r(1, 8, 14, 7, tom('barro', 2));
    for (let y = 8; y < 15; y += 3) { t.r(1, y, 14, 1, tom('barro', 3)); for (let x = (y % 2 ? 4 : 9); x < 15; x += 7) t.r(x, y, 1, 3, tom('barro', 3)); }
    t.r(1, 8, 14, 1, tom('barro', 0));
    t.r(4, 4, 3, 1, tom('barro', 2)); t.r(10, 5, 3, 1, tom('barro', 2));
    if (rachado) RACHA(t, [[6, 3], [7, 4], [7, 5], [8, 6], [9, 7], [8, 8], [8, 10], [9, 11], [9, 12]]);
  }, { tintaContorno: '#1c1326' });
}

// porta da casa, vista de dentro (o telhado cobre a casa por fora e só mostra um relevo dela): arco de
// madeira em duas folhas com tiras de ferro e argolas, moldura dourada, pedra-chave na cor do time e
// lanternas acesas ao lado, aberta numa parede de tijolo
function porta(time, rachado) {
  const t = new Tela(S, S), T = PALETA[time], ouro = PALETA.ouro, couro = PALETA.couro;
  // parede de tijolo em volta (a face da parede)
  t.r(0, 0, S, S, tom('barro', 2));
  for (let y = 3; y < S; y += 4) { t.r(0, y, S, 1, tom('barro', 3)); for (let x = (y % 8 === 3 ? 3 : 7); x < S; x += 8) t.r(x, y - 3, 1, 3, tom('barro', 3)); }
  t.r(0, 0, S, 1, tom('barro', 1));
  // o arco: moldura dourada (degraus nos cantos de cima) e a madeira por dentro
  const moldura = (c, ins) => { t.r(3 + ins, 5 + ins, 10 - 2 * ins, 11 - ins, c); t.r(4 + ins, 4 + ins, 8 - 2 * ins, 1, c); t.r(5 + ins, 3 + ins, 6 - 2 * ins, 1, c); };
  const sombraArco = tom('barro', 3);
  t.r(2, 5, 12, 11, sombraArco); t.r(3, 4, 10, 1, sombraArco); t.r(4, 3, 8, 1, sombraArco); t.r(5, 2, 6, 1, sombraArco);   // sombra do arco na parede
  moldura(ouro[1], 0);
  t.r(3, 5, 10, 1, ouro[0]); t.r(4, 4, 8, 1, ouro[0]); t.r(5, 3, 6, 1, ouro[0]);                    // luz no alto da moldura
  t.r(12, 6, 1, 10, ouro[2]);                                                                       // sombra do lado direito
  moldura(couro[1], 1);
  // tábuas das duas folhas e a fresta do meio
  for (const x of [5, 6]) t.r(x, 5, 1, 11, couro[0]);
  t.r(7, 4, 2, 12, couro[3]);
  for (const x of [9, 10]) t.r(x, 5, 1, 11, couro[2]);
  t.r(4, 6, 1, 10, couro[2]); t.r(11, 6, 1, 10, couro[3]);
  // tiras de ferro com rebites e as argolas douradas
  for (const y of [7, 12]) { t.r(4, y, 8, 1, tom('metal', 2)); t.p(5, y, tom('metal', 0)); t.p(10, y, tom('metal', 0)); }
  t.p(6, 10, ouro[0]); t.p(6, 11, ouro[2]); t.p(9, 10, ouro[0]); t.p(9, 11, ouro[2]);
  // pedra-chave do arco, na cor do time
  t.r(6, 0, 4, 4, ouro[2]); t.r(6, 0, 4, 1, ouro[0]); t.r(7, 1, 2, 2, T[1]); t.p(7, 1, T[0]); t.p(8, 2, T[2]);
  // lanternas acesas nos dois lados do arco
  for (const lx of [0, 14]) {
    t.r(lx, 3, 2, 1, tom('metal', 2)); t.r(lx, 4, 2, 2, tom('fogo', 1)); t.p(lx + (lx ? 1 : 0), 4, tom('fogo', 0));
  }
  if (rachado) RACHA(t, [[5, 6], [6, 7], [6, 9], [7, 10], [7, 12], [9, 7], [9, 8]]);
  return t;
}

// escada de madeira subindo, sobre o chão
function escada() {
  const degraus = sprite(S, S, (t) => {
    for (let i = 0; i < 4; i++) { t.r(2, 2 + i * 3, 12, 2, base('madeira')); t.r(2, 4 + i * 3, 12, 1, tom('madeira', 3)); }
    t.r(1, 1, 1, 14, base('couro')); t.r(14, 1, 1, 14, base('couro'));
  }, { tintaContorno: '#1c1326' });
  const t = new Tela(S, S); t.r(0, 0, S, S, tom('chao', 1)); t.colar(degraus, 0, 0);
  return t;
}

// tapete de entrada, na frente da porta (sobre o chão): franjas nas pontas, borda na cor do time, miolo
// claro e uma seta (chevron) apontando para a porta: bate o olho e se sabe por onde entrar.
// `lado`: para onde a seta aponta ('esquerda' = a porta fica à esquerda do tapete).
function tapete(time, lado) {
  const t = new Tela(S, S), T = PALETA[time], osso = PALETA.osso, ouro = PALETA.ouro;
  // franjas (fios alternados) em cima e embaixo
  for (let x = 3; x <= 12; x++) for (const y of [0, 14, 15, 1]) {
    const fio = (x % 2 === 0) ? osso[1] : osso[2];
    if (y === 1 || y === 14) t.p(x, y, osso[2]); else t.p(x, y, fio);
  }
  t.r(2, 2, 12, 12, TINTA);                                  // contorno do tapete
  t.r(3, 3, 10, 10, T[1]);                                   // borda do time
  t.r(3, 3, 10, 1, T[0]); t.r(3, 12, 10, 1, T[2]);            // luz em cima, sombra embaixo
  t.r(4, 4, 8, 8, osso[1]);                                  // miolo claro
  t.r(4, 4, 8, 1, osso[0]); t.r(4, 11, 8, 1, osso[2]);
  t.r(4, 4, 1, 8, osso[1]); t.r(11, 4, 1, 8, osso[2]);
  for (let y = 5; y <= 10; y++) { t.p(4, y, T[0]); t.p(11, y, T[2]); }   // fio colorido nas laterais do miolo
  // seta apontando para a porta
  const pts = [[8, 5], [7, 6], [6, 7], [5, 8], [6, 9], [7, 10], [8, 11]].map(([x, y]) => [lado === 'esquerda' ? x : 15 - x, y]);
  // ponta em V: dois pixels de espessura
  for (const [x, y] of pts) { t.p(x, y, T[1]); t.p(x + (lado === 'esquerda' ? 1 : -1), y, T[1]); }
  // rebite dourado no meio da borda de cima e de baixo
  t.p(8, 3, ouro[0]); t.p(8, 12, ouro[2]);
  return t;
}

// telhas 16 x 16 que emendam dos quatro lados (fiadas de 4 px, desencontradas, na cor do time)
function telhado(time) {
  const t = new Tela(S, S);
  const W = (x, y, w, h, c) => { for (let i = 0; i < w; i++) t.r((((x + i) % S) + S) % S, y, 1, h, c); };
  for (let fila = 0; fila < 4; fila++) {
    const off = fila % 2 ? 4 : 0, y = fila * 4;
    for (let k = 0; k < 2; k++) {
      const x = k * 8 + off;
      W(x, y, 8, 3, base(time)); W(x, y, 8, 1, tom(time, 0)); W(x, y + 3, 8, 1, tom(time, 3)); W(x, y, 1, 3, tom(time, 2));
      W(x + 4, y + 1, 1, 1, tom(time, 2)); W(x + 6, y + 2, 1, 1, tom(time, 2));
    }
  }
  return t;
}


// armazém (um por time, o jogador o coloca no mapa): uma pilha de caixotes e um barril de metal, com a
// faixa do time na caixa grande. Visto em 3/4 sobre o chão (o resto do tile fica transparente).
function armazemDoTime(time) {
  return sprite(S, S, (t) => {
    t.r(1, 7, 9, 8, base('madeira'));                       // caixote grande
    t.r(2, 2, 6, 5, base('madeira'));                       // caixote pequeno em cima
    t.e(12, 10.5, 3, 4.5, base('metal'));                   // barril
    t.r(1, 10, 9, 2, base(time));                           // faixa do time no caixote grande
  }, { tintaContorno: '#1c1326', depois: (t) => {
    t.r(1, 7, 9, 1, tom('madeira', 0)); t.r(2, 2, 6, 1, tom('madeira', 0));            // topo claro dos caixotes
    t.r(1, 14, 9, 1, tom('madeira', 3)); t.r(2, 6, 6, 1, tom('madeira', 2));          // base e junta escuras
    t.linha(2, 8, 9, 13, tom('madeira', 2)); t.linha(9, 8, 2, 13, tom('madeira', 2)); // travessas em X no caixote grande
    t.r(1, 10, 9, 1, tom(time, 0)); t.r(1, 11, 9, 1, tom(time, 2));                    // luz e sombra da faixa
    t.r(4, 3, 1, 3, tom('madeira', 2));                                                  // tábua do caixote pequeno
    t.r(10, 7, 4, 1, tom('metal', 0)); t.r(10, 9, 4, 1, tom('metal', 2)); t.r(10, 12, 4, 1, tom('metal', 2));   // aros do barril
    t.p(10, 8, '#ffffff');
    sombraChao(t, 8, 15.2, 7, 1);
  } });
}

// armazém antes do conserto (be61): o caixote grande arrombado, com o X partido e a faixa rasgada, o
// caixote pequeno caído de lado e o barril tombado, com as tábuas soltas no chão.
function armazemQuebrado(time) {
  return sprite(S, S, (t) => {
    t.r(1, 8, 9, 7, base('madeira'));                       // caixote grande
    t.apagar(1, 8, 2, 1); t.apagar(6, 8, 2, 2);             // beirada de cima quebrada
    t.poli([[1, 6], [4, 2], [7, 5], [4, 9]], base('madeira'));   // caixote pequeno, caído de lado
    t.e(12.5, 12.2, 3, 2.8, base('metal'));                 // barril tombado
    t.r(1, 11, 3, 2, base(time)); t.r(7, 11, 3, 2, base(time));   // faixa do time rasgada no meio
  }, { tintaContorno: '#1c1326', depois: (t) => {
    t.r(3, 9, 1, 1, tom('madeira', 0)); t.r(8, 10, 2, 1, tom('madeira', 0));          // o que sobrou do topo claro
    t.r(1, 14, 9, 1, tom('madeira', 3));
    t.r(4, 10, 3, 3, TINTA); t.p(5, 9, TINTA); t.p(5, 13, TINTA); t.p(7, 11, TINTA);  // rombo
    t.p(4, 10, tom('madeira', 2)); t.p(6, 12, tom('madeira', 2));                      // lascas na borda do rombo
    t.linha(2, 9, 3, 10, tom('madeira', 2)); t.linha(8, 13, 9, 14, tom('madeira', 2)); // restos do X
    t.linha(3, 5, 5, 7, tom('madeira', 3)); t.p(4, 4, TINTA);                          // tampa rachada
    t.r(11, 10, 1, 5, tom('metal', 2)); t.r(14, 10, 1, 2, tom('metal', 2));            // aros, um deles partido
    t.p(12, 11, TINTA); t.p(13, 12, TINTA); t.p(12, 13, TINTA);                        // amassado
    t.linha(10, 7, 14, 4, tom('madeira', 1)); t.linha(10, 8, 14, 5, tom('madeira', 3));   // tábua solta
    t.p(9, 4, tom('madeira', 0)); t.p(15, 8, tom('metal', 1));                          // farpas
    sombraChao(t, 8, 15.2, 7.5, 1);
  } });
}

// loja da casa (uma por time, já nasce pronta no cômodo): um balcão de madeira com toldo listrado nas cores do
// time, uma moeda de ouro e uma poção em cima. Visto em 3/4 (o resto do tile fica transparente).
function lojaDaCasa(time) {
  return sprite(S, S, (t) => {
    t.r(1, 1, 14, 5, base('tecidoBranco'));                 // toldo
    for (let x = 1; x < 15; x += 4) t.r(x, 1, 2, 5, base(time));   // listras do time
    t.r(2, 6, 2, 8, base('madeira')); t.r(12, 6, 2, 8, base('madeira'));   // postes
    t.r(1, 9, 14, 6, base('madeira'));                      // balcão
    t.r(1, 12, 14, 2, base('couro'));                       // faixa da frente
  }, { tintaContorno: '#1c1326', depois: (t) => {
    t.r(1, 1, 14, 1, tom('tecidoBranco', 0)); t.r(1, 5, 14, 1, tom('tecidoBranco', 2));   // luz e beiral do toldo
    for (let x = 1; x < 15; x += 4) { t.r(x, 1, 2, 1, tom(time, 0)); t.r(x, 5, 2, 1, tom(time, 2)); }
    for (let x = 3; x < 15; x += 4) t.p(x, 6, tom(time, 3));        // dentes do beiral
    t.r(1, 9, 14, 1, tom('madeira', 0)); t.r(1, 14, 14, 1, tom('madeira', 3));
    t.r(1, 12, 14, 1, tom('couro', 0)); t.p(7, 13, base('ouro')); t.p(8, 13, base('ouro'));
    t.e(5, 8, 1.6, 1.2, base('ouro')); t.p(4, 7, tom('ouro', 0));   // moeda em cima do balcão
    t.r(10, 7, 3, 2, base('vermelho')); t.p(10, 7, tom('vermelho', 0)); t.p(12, 8, tom('vermelho', 2)); t.p(11, 6, base('tecidoBranco'));   // poção
    sombraChao(t, 8, 15.2, 7, 1);
  } });
}

// bandeira 16 x 24 tremulando: o pano ondula em 4 quadros
function bandeira(time, f) {
  return sprite(S, 24, (t) => {
    t.r(3, 2, 2, 20, base('madeira'));                 // mastro
    t.e(4, 2, 1.6, 1.6, base('ouro'));
    for (let x = 0; x < 10; x++) {
      const onda = Math.round(Math.sin((x / 10) * Math.PI * 1.5 - f * (Math.PI / 2)) * 1.2 * (x / 9));
      const h = 7 - Math.floor(x / 5);
      t.r(5 + x, 4 + onda, 1, h, base(time));
      if (x % 3 === 1) t.p(5 + x, 4 + onda + 2, tom(time, 2));
    }
  }, { depois: (t) => { sombraChao(t, 5, 22.2, 4, 1.4); t.r(2, 21, 4, 1, tom('pedra', 2)); } });
}

export default function () {
  const saidas = ['vermelho', 'azul'].map((time) => {
    const quadros = {
      muro: muro(time, false), 'muro-rachado': muro(time, true), portao: portao(time, false), 'portao-rachado': portao(time, true),
      'parede-casa': paredeCasa(time, false), 'parede-casa-rachada': paredeCasa(time, true), porta: porta(time, false), 'porta-rachada': porta(time, true),
      escada: escada(), armazem: armazemDoTime(time), 'armazem-quebrado': armazemQuebrado(time), loja: lojaDaCasa(time), tapete: tapete(time, time === 'vermelho' ? 'esquerda' : 'direita'), telhado: telhado(time),
    };
    // a bandeira é mais alta: entra numa tela 16x24 junto com as outras pra a folha ficar arrumada
    const ancoras = {};
    for (let f = 0; f < 4; f++) { quadros[`bandeira-${f}`] = bandeira(time, f); ancoras[`bandeira-${f}`] = { x: 0.3, y: 1 }; }
    return { nome: `construcoes/base-${time}`, quadros, ancora: { x: 0, y: 0 }, ancoras, animacoes: { bandeira: [0, 1, 2, 3].map((f) => `bandeira-${f}`) }, fps: 6, colunas: 8, zoomPrevia: 8 };
  });
  // prévia solta (não vai pro jogo): uma muralha com o portão no meio, no tamanho em que aparece no jogo
  const cena = new Tela(16 * 9, 16 * 4);
  for (let y = 0; y < 4; y++) for (let x = 0; x < 9; x++) cena.r(x * 16, y * 16, 16, 16, tom('chao', (x + y) % 2 ? 1 : 2));
  const q = saidas[0].quadros;
  for (let x = 0; x < 9; x++) cena.colar(x === 4 ? q.portao : q.muro, x * 16, 16);
  for (let y = 0; y < 3; y++) cena.colar(q.muro, 6 * 16 + 0, y === 1 ? 0 : 0);
  return [...saidas, { previa: 'cena-muralha', tela: cena, zoom: 10 }];
}
export { Tela };
