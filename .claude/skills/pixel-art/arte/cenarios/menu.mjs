// =====================================================================
//  CENÁRIOS DO MENU: as peças das telas de sala, vistas de lado (parede no fundo, chão embaixo).
//  O jogo monta as cenas com estas peças soltas (cada tela é mais larga ou mais estreita conforme o
//  aparelho), então nada aqui é uma imagem de fundo inteira.
//
//  Dentro da casa (tela inicial):
//    piso            16 x 16  tábuas de madeira (ladrilho, sem contorno; repete para os lados)
//    parede          16 x 16  tijolo de barro da casa (ladrilho, sem contorno; repete)
//    rodape          16 x 6   friso de madeira entre a parede e o piso (repete para os lados)
//    mesa            48 x 36  mesa com o mapa, a coroa e a vela: CRIAR SALA
//    quadro          48 x 40  quadro de cortiça com papéis pregados: SALAS ABERTAS
//    porta-0..3      32 x 48  porta em arco de pedra, fechada até toda aberta com a luz de fora: ENTRAR COM CÓDIGO
//    tocha-0..3      16 x 32  tocha de parede acesa (loop)
//  Fora da casa (a sala, com o mural):
//    fachada         96 x 88  a frente da casa, com a porta aberta e a janela acesa
//    moldura         48 x 48  moldura de madeira do mural e das placas (o jogo estica o meio: 8 px de borda)
//    poste           12 x 40  poste de madeira que segura o mural
//  Prévias (não vão para o jogo): cena-menu-casa e cena-menu-sala.
// =====================================================================
import { Tela, sprite, base, tom, TINTA, novaRampa, PALETA, sombraChao } from '../../kit/pixel.mjs';
import { TILES } from '../tiles/caverna.mjs';
import { quadrosDe, LOOK } from '../personagens/aventureiro.mjs';
import { escrever } from '../../kit/previa.mjs';
import { ITENS } from '../itens/itens.mjs';
import baseDoTime from '../construcoes/base-do-time.mjs';

if (!PALETA.barro) novaRampa('barro', ['#e0b088', '#b8734f', '#7e4634', '#4a2832']);
const M = (i) => tom('madeira', i), B = (i) => tom('barro', i), F = (i) => tom('fogo', i);
const LUZ_DE_FORA = '#fff6c0';
const FUNDO_MURAL = '#1c1326';

// ---------------------------------------------------------------------
//  Ladrilhos (sem contorno)
// ---------------------------------------------------------------------
function piso() {
  const t = new Tela(16, 16);
  t.r(0, 0, 16, 16, M(1));
  for (const y of [0, 5, 10]) { t.r(0, y, 16, 1, M(0)); t.r(0, y + 4, 16, 1, M(3)); t.r(0, y + 3, 16, 1, M(2)); }
  t.r(0, 15, 16, 1, M(3));
  for (const [x, y] of [[5, 0], [12, 5], [3, 10]]) t.r(x, y, 1, 5, M(3));      // emendas das tábuas
  for (const [x, y] of [[9, 2], [2, 7], [13, 12]]) t.p(x, y, M(2));            // nós da madeira
  return t;
}
function parede() {
  const t = new Tela(16, 16);
  t.r(0, 0, 16, 16, B(2));
  for (const y of [3, 7, 11, 15]) t.r(0, y, 16, 1, B(3));
  for (const [x, y] of [[4, 0], [12, 0], [0, 4], [8, 4], [4, 8], [12, 8], [0, 12], [8, 12]]) t.r(x, y, 1, 3, B(3));
  for (const [x, y] of [[6, 1], [10, 5], [1, 9], [14, 13]]) t.r(x, y, 2, 1, B(1));   // tijolos mais claros
  return t;
}
function rodape() {
  const t = new Tela(16, 6);
  t.r(0, 0, 16, 6, M(2)); t.r(0, 0, 16, 1, M(0)); t.r(0, 1, 16, 1, M(1)); t.r(0, 5, 16, 1, TINTA);
  t.p(7, 3, M(3)); t.p(8, 3, M(3));
  return t;
}

// ---------------------------------------------------------------------
//  Móveis da casa
// ---------------------------------------------------------------------
const mesa = () => sprite(48, 36, (t) => {
  t.r(2, 15, 44, 5, base('madeira'));                       // tampo
  t.r(5, 20, 4, 15, base('madeira')); t.r(39, 20, 4, 15, base('madeira'));   // pés
  t.r(9, 27, 30, 2, tom('madeira', 2));                     // travessa
  t.r(9, 10, 20, 5, base('osso'));                          // mapa aberto
  t.r(7, 9, 3, 7, base('osso')); t.r(28, 9, 3, 7, base('osso'));             // pontas enroladas
  t.poli([[33, 15], [33, 8], [35, 11], [37.5, 7], [40, 11], [42, 8], [42, 15]], base('ouro'));   // coroa
  t.r(21, 4, 2, 6, base('tecidoBranco'));                   // vela
}, { depois: (t) => {
  t.r(11, 12, 5, 1, tom('calca', 1)); t.r(18, 11, 6, 1, tom('calca', 1)); t.r(13, 13, 9, 1, tom('vermelho', 1));   // riscos do mapa
  t.p(25, 12, tom('vermelho', 1)); t.p(26, 13, tom('vermelho', 1)); t.p(24, 13, tom('vermelho', 1));               // o X do mapa
  t.p(35, 13, tom('vermelho', 1)); t.p(40, 13, tom('azul', 1)); t.p(37, 12, '#ffffff');                            // joias da coroa
  t.r(21, 1, 2, 3, F(1)); t.p(21, 0, F(0)); t.p(22, 2, '#ffffff');                                                 // chama
  sombraChao(t, 24, 35, 22, 1.4);
} });

const quadro = () => sprite(48, 40, (t) => {
  t.r(1, 3, 46, 36, base('madeira'));                       // moldura
  t.r(5, 7, 38, 28, base('couro'));                         // cortiça
  t.r(8, 10, 10, 12, base('osso')); t.r(21, 9, 9, 9, base('osso')); t.r(32, 11, 8, 13, base('osso')); t.r(19, 21, 11, 11, base('osso'));   // papéis
  t.r(22, 0, 4, 3, base('metal'));                          // prego que segura o quadro
}, { depois: (t) => {
  for (const [x, y, w] of [[10, 13, 6], [10, 15, 5], [10, 17, 6], [23, 12, 5], [23, 14, 4], [34, 14, 4], [34, 16, 4], [34, 19, 3], [21, 24, 7], [21, 26, 6], [21, 28, 7]]) t.r(x, y, w, 1, tom('calca', 1));
  t.p(12, 10, tom('vermelho', 1)); t.p(25, 9, tom('azul', 1)); t.p(35, 11, tom('vermelho', 1)); t.p(24, 21, tom('ouro', 1));   // alfinetes
} });

// Porta em arco de pedra. `q`: 0 fechada · 1 entreaberta · 2 meio aberta · 3 toda aberta.
// A folha de madeira encolhe para a esquerda e a luz de fora aparece no vão.
function porta(q) {
  const vao = (t, cor, x0, x1) => {                          // o vão em arco, entre as colunas x0 e x1
    for (let y = 9; y < 47; y++) for (let x = Math.max(6, x0); x < Math.min(26, x1); x++) {
      const dentro = y >= 15 || Math.hypot(x + 0.5 - 16, (y + 0.5 - 15) * 1.6) <= 10;
      if (dentro) t.p(x, y, cor);
    }
  };
  const folha = [20, 13, 7, 2][q];                           // largura da folha de madeira
  return sprite(32, 48, (t) => {
    t.r(2, 8, 28, 39, base('pedra')); t.r(5, 4, 22, 4, base('pedra')); t.r(9, 2, 14, 2, base('pedra'));   // arco de pedra
    t.r(14, 1, 4, 5, base('ouro'));                          // pedra-chave
    vao(t, LUZ_DE_FORA, 6, 26);                              // por trás da folha: a luz de fora
    vao(t, base('madeira'), 6, 6 + folha);                   // a folha da porta
  }, { depois: (t) => {
    if (q === 0) {
      for (const x of [11, 16, 21]) t.r(x, 13, 1, 34, M(3));             // tábuas
      t.r(6, 20, 20, 2, tom('metal', 2)); t.r(6, 36, 20, 2, tom('metal', 2));   // tiras de ferro
      t.r(21, 28, 2, 3, tom('ouro', 1)); t.p(21, 28, '#ffffff');         // argola
    } else {
      vao(t, F(1), 6 + folha, 8 + folha);                                // a luz esquenta junto da folha
      if (q < 3) t.r(6, 20, folha, 2, tom('metal', 2));
      for (let y = 14; y < 47; y += 3) t.p(25 - (y % 5), y, '#ffffff');  // brilho na luz
    }
    t.r(2, 46, 28, 1, tom('pedra', 3));
  } });
}

// Estante de livros com o manual do jogo aberto em cima (um livro grande, de capa roxa e fecho de ouro): MANUAL.
const estante = () => sprite(32, 48, (t) => {
  t.r(2, 10, 28, 37, base('madeira'));                      // corpo da estante
  t.r(4, 6, 24, 6, base('roxo'));                           // o livro aberto em cima (capa)
  t.r(5, 2, 11, 6, base('osso')); t.r(16, 2, 11, 6, base('osso'));   // as duas páginas abertas
}, { depois: (t) => {
  t.r(4, 13, 24, 32, M(3));                                 // fundo escuro das prateleiras
  for (const y of [22, 32, 44]) { t.r(3, y, 26, 2, M(1)); t.r(3, y, 26, 1, M(0)); }   // tábuas das prateleiras
  // Lombadas dos livros: [cor, largura, altura], uma fila por prateleira (o chão de cada uma em y = fila).
  const filas = {
    22: [['vermelho', 3, 8], ['azul', 3, 7], ['verde', 2, 8], ['ouro', 3, 6], ['roxo', 4, 8], ['vermelho', 3, 7], ['azul', 3, 8]],
    32: [['verde', 3, 7], ['roxo', 3, 8], ['vermelho', 4, 8], ['azul', 2, 6], ['ouro', 3, 8], ['verde', 3, 7], ['roxo', 3, 6]],
    44: [['azul', 4, 10], ['ouro', 2, 8], ['vermelho', 3, 10], ['roxo', 3, 9], ['verde', 4, 10], ['azul', 3, 8]],
  };
  for (const [fila, livros] of Object.entries(filas)) {
    let x = 5;
    for (const [cor, w, h] of livros) {
      if (x + w > 27) break;
      const topo = Number(fila) - h;
      t.r(x, topo, w, h, tom(cor, 1)); t.r(x, topo, w, 1, tom(cor, 0)); t.r(x + w - 1, topo + 1, 1, h - 1, tom(cor, 2));
      t.r(x, topo + 2, w, 1, tom('ouro', 1));                 // faixa dourada na lombada
      x += w;
    }
  }
  t.r(16, 2, 1, 6, tom('osso', 2));                         // vinco do meio do livro
  for (const y of [3, 5]) { t.r(6, y, 8, 1, tom('calca', 1)); t.r(18, y, 7, 1, tom('calca', 1)); }   // linhas escritas
  t.r(6, 7, 5, 1, tom('calca', 1));
  t.r(20, 6, 4, 1, tom('vermelho', 1)); t.p(22, 5, tom('vermelho', 1));   // desenho da bandeira na página
  t.r(15, 7, 3, 3, tom('ouro', 1)); t.p(15, 7, '#ffffff');  // fecho de ouro
  t.p(9, 1, F(0)); t.p(24, 0, F(0)); t.p(27, 2, '#ffffff'); // brilhinho mágico do manual
  sombraChao(t, 16, 47, 14, 1.2);
} });

function tocha(q) {
  return sprite(16, 32, (t) => {
    t.r(7, 17, 2, 12, base('madeira'));                      // cabo
    t.r(5, 15, 6, 3, base('metal'));                         // copo de ferro
    t.r(4, 22, 8, 2, base('metal'));                         // suporte na parede
  }, { depois: (t) => {
    const alto = [9, 11, 8, 10][q], vento = [0, 1, 0, -1][q];
    for (let y = 0; y < alto; y++) {                          // chama: larga embaixo, ponta que balança
      const k = y / alto, meia = Math.max(0.6, 3.2 * (1 - k) ** 0.8), cx = 8 + vento * k;
      for (let x = Math.floor(cx - meia); x < Math.ceil(cx + meia); x++) t.p(x, 14 - y, Math.abs(x + 0.5 - cx) < meia * 0.45 ? (k < 0.5 ? '#ffffff' : F(0)) : k < 0.6 ? F(1) : F(2));
    }
    t.p(8 + vento * 2, 14 - alto - 1, F(2));
  } });
}

// ---------------------------------------------------------------------
//  Fora da casa
// ---------------------------------------------------------------------
const fachada = () => sprite(96, 88, (t) => {
  t.r(8, 36, 80, 51, base('barro'));                         // parede
  t.poli([[0, 40], [16, 8], [80, 8], [96, 40]], base('calca'));   // telhado
  t.r(40, 4, 16, 6, base('pedra'));                          // chaminé
  t.r(34, 48, 28, 39, base('madeira'));                      // batente da porta
  t.r(68, 52, 14, 14, base('madeira'));                      // janela
  t.r(14, 56, 6, 8, base('metal'));                          // lanterna
}, { pontilhado: true, depois: (t) => {
  for (let y = 12; y < 40; y += 6) for (let x = 6 + ((y / 6) % 2) * 6; x < 92; x += 12) if (t.cheio(x, y) && t.cheio(x + 5, y)) t.r(x, y, 6, 1, tom('calca', 3));   // telhas
  for (let y = 44; y < 86; y += 5) { t.r(9, y, 78, 1, B(2)); for (let x = 12 + ((y / 5) % 2) * 6; x < 86; x += 12) t.r(x, y - 4, 1, 4, B(2)); }                       // tijolos
  t.r(34, 48, 28, 39, M(1)); t.r(34, 48, 28, 2, M(0)); t.r(34, 48, 2, 39, M(0)); t.r(60, 48, 2, 39, M(2));                                                           // batente por cima dos tijolos
  t.r(37, 51, 22, 36, '#2a1820');                             // dentro da casa, escuro e quente
  t.r(37, 78, 22, 9, M(2)); t.r(37, 78, 22, 1, M(1));         // piso lá dentro
  t.r(41, 56, 14, 22, 'rgba(255,196,58,0.25)');               // luz da tocha lá dentro
  t.r(68, 52, 14, 14, M(1)); t.r(70, 54, 10, 10, F(1)); t.r(70, 54, 10, 3, F(0)); t.r(74, 54, 2, 10, M(2)); t.r(70, 58, 10, 2, M(2));   // janela acesa
  t.r(15, 58, 4, 5, F(1)); t.p(16, 59, '#ffffff');            // lanterna acesa
  t.r(46, 2, 4, 2, PALETA.tecidoBranco[2]);                   // fumaça da chaminé
  sombraChao(t, 48, 87, 44, 1.5);
} });

function moldura() {
  const t = new Tela(48, 48);
  t.r(0, 0, 48, 48, TINTA);
  t.r(1, 1, 46, 46, M(1));
  t.r(1, 1, 46, 2, M(0)); t.r(1, 1, 2, 46, M(0)); t.r(1, 45, 46, 2, M(3)); t.r(45, 1, 2, 46, M(2));
  t.r(6, 6, 36, 36, TINTA); t.r(7, 7, 34, 34, FUNDO_MURAL);
  t.r(3, 5, 1, 38, M(2)); t.r(44, 5, 1, 38, M(3));           // veios
  for (const [x, y] of [[2, 2], [43, 2], [2, 43], [43, 43]]) { t.r(x, y, 3, 3, tom('ouro', 1)); t.p(x, y, '#ffffff'); t.p(x + 2, y + 2, tom('ouro', 3)); }   // rebites
  return t;
}

const poste = () => sprite(12, 40, (t) => {
  t.r(4, 1, 4, 36, base('madeira'));
  t.r(2, 35, 8, 4, base('pedra'));
}, { depois: (t) => { t.r(4, 10, 4, 1, M(3)); t.r(4, 22, 4, 1, M(3)); sombraChao(t, 6, 39, 5, 1); } });

// ---------------------------------------------------------------------
//  Prévias: as duas cenas montadas (o jogo monta parecido, em qualquer largura)
// ---------------------------------------------------------------------
function preencher(tela, ladrilho, x0, y0, x1, y1) {
  for (let y = y0; y < y1; y += ladrilho.h) for (let x = x0; x < x1; x += ladrilho.w) tela.colar(ladrilho, x, y);
}
const texto = (tela, s, x, y, cor) => escrever(tela, s, x, y, cor, 1);

function cenaCasa(P) {
  const W = 256, H = 144, CHAO = 108;
  const t = new Tela(W, H);
  preencher(t, P.parede, 0, 0, W, CHAO);
  preencher(t, P.piso, 0, CHAO, W, H);
  preencher(t, P.rodape, 0, CHAO - 3, W, CHAO + 3);
  t.r(0, 0, W, 10, 'rgba(20,14,28,0.55)');                                    // sombra no alto da parede
  const noChao = (q, x) => t.colar(q, x, CHAO + 6 - q.h);
  t.colar(P['tocha-0'], 4, 40); t.colar(P['tocha-2'], 236, 40);
  noChao(P.estante, 22);
  noChao(P.mesa, 64);
  t.colar(P.quadro, 124, 38);
  noChao(P['porta-0'], 200);
  const heroi = quadrosDe({ ...LOOK, time: 'vermelho' }).quadros['direita-parado-0'];
  t.colar(heroi, 178, CHAO + 8 - heroi.h);
  // plaquinhas (no jogo são texto de verdade)
  for (const [s, x, y] of [['MANUAL', 20, 50], ['CRIAR SALA', 58, 60], ['SALAS ABERTAS', 109, 28], ['CODIGO', 197, 50]]) { t.r(x - 2, y - 2, s.length * 6 + 3, 11, TINTA); texto(t, s, x, y, tom('ouro', 0)); }
  return t;
}

// O painel da sala, do lado de fora: em vez de uma lista de texto, dois quadros lado a lado, um de cada
// cor, cada um com a bandeira do time e as cinco vagas mostrando o BONECO de quem está nelas.
// Bate o olho e se entende: quem está em qual time, quantas vagas sobram e onde clicar.
function cenaSala(P) {
  const W = 400, H = 225, CHAO = 190;
  const T = TILES(), I = ITENS();
  const bases = baseDoTime();
  const bandeira = { vermelho: bases[0].quadros['bandeira-1'], azul: bases[1].quadros['bandeira-2'] };
  const boneco = (time) => quadrosDe({ ...LOOK, time }).quadros['baixo-parado-0'];
  const t = new Tela(W, H);
  preencher(t, T.rocha, 0, 0, W, CHAO - 16);
  preencher(t, T['rocha-frente'], 0, CHAO - 16, W, CHAO);
  for (let x = 0; x < W; x += 16) { t.colar(T['chao-sombra'], x, CHAO); t.colar(T[`chao-${(x / 16 + 2) % 4}`], x, CHAO + 16); t.colar(T[`chao-${(x / 16) % 4}`], x, CHAO + 32); }
  t.colar(P.fachada, -52, CHAO + 4 - P.fachada.h);

  // moldura de madeira esticada (cantos de 8 px) entre dois postes
  const mx = 76, my = 4, mw = 318, mh = 180, m = P.moldura;
  t.colar(P.poste, mx + 24, CHAO + 4 - 40); t.colar(P.poste, mx + mw - 36, CHAO + 4 - 40);
  const copiar = (dx, dy, sx, sy) => { const c = m.ler(sx, sy); t.p(dx, dy, `rgba(${c[0]},${c[1]},${c[2]},1)`); };
  t.r(mx, my, mw, mh, FUNDO_MURAL);
  for (let x = 0; x < mw; x++) for (let y = 0; y < 8; y++) { const sx = x < 8 ? x : x >= mw - 8 ? 48 - (mw - x) : 8 + (x % 32); copiar(mx + x, my + y, sx, y); copiar(mx + x, my + mh - 8 + y, sx, 40 + y); }
  for (let y = 8; y < mh - 8; y++) for (let x = 0; x < 8; x++) { copiar(mx + x, my + y, x, 8 + (y % 32)); copiar(mx + mw - 8 + x, my + y, 40 + x, 8 + (y % 32)); }

  const ix = mx + 14, iy = my + 13, iw = mw - 28;
  // cabeçalho: nome da sala à esquerda; à direita, a placa dourada com a chave e o código, bem grande
  t.colar(I['cadeado-aberto'], ix, iy - 3);
  texto(t, 'SALA DE TESTE', ix + 20, iy + 2, '#ffffff');
  texto(t, 'CHAME OS AMIGOS PELO CODIGO', ix + 20, iy + 13, tom('roxo', 0));
  const px = ix + iw - 96;
  t.r(px, iy - 4, 96, 24, TINTA); t.r(px + 1, iy - 3, 94, 22, tom('ouro', 2)); t.r(px + 2, iy - 2, 92, 20, '#2a1c10');
  t.colar(I.chave, px + 5, iy);
  escrever(t, 'TJAVU', px + 26, iy + 1, tom('ouro', 0), 2);

  // os dois times, lado a lado, com as espadas cruzadas no meio
  // Cada vaga é uma LINHA: o rosto do boneco e o nome ao lado. Cabe o maior nome permitido (16 letras).
  const ty = iy + 28, tw = 138, th = 112;
  const rosto = (time, x, y) => { const b = boneco(time); for (let yy = 0; yy < 13; yy++) for (let xx = 0; xx < 16; xx++) { const c = b.ler(xx, yy); if (c[3] > 0) t.p(x + xx, y + yy, `rgba(${c[0]},${c[1]},${c[2]},1)`); } };
  const coroinha = (x, y) => { t.r(x, y + 2, 7, 3, tom('ouro', 1)); t.p(x, y, tom('ouro', 0)); t.p(x + 3, y, tom('ouro', 0)); t.p(x + 6, y, tom('ouro', 0)); t.p(x, y + 1, tom('ouro', 1)); t.p(x + 3, y + 1, tom('ouro', 1)); t.p(x + 6, y + 1, tom('ouro', 1)); };
  const time = (x, nome, cor, fundo, jogadores, botao) => {
    t.r(x, ty, tw, th, TINTA); t.r(x + 1, ty + 1, tw - 2, th - 2, tom(cor, 1)); t.r(x + 3, ty + 3, tw - 6, th - 6, fundo);
    t.r(x + 3, ty + 3, tw - 6, 14, tom(cor, 2));                                   // faixa do título na cor do time
    t.colar(bandeira[cor], x + 4, ty - 8);
    texto(t, nome, x + 24, ty + 7, '#ffffff');
    texto(t, `${jogadores.length}/5`, x + tw - 26, ty + 7, tom(cor, 0));
    for (let i = 0; i < 5; i++) {
      const lx = x + 6, ly = ty + 20 + i * 15, j = jogadores[i];
      if (j) {
        t.r(lx, ly, tw - 12, 14, j.voce ? tom('ouro', 1) : tom(cor, 3)); t.r(lx + 1, ly + 1, tw - 14, 12, '#0e0914');
        rosto(cor, lx + 1, ly + 1);
        texto(t, j.nome, lx + 20, ly + 4, j.voce ? tom('ouro', 0) : '#ffffff');
        if (j.dono) coroinha(lx + tw - 22, ly + 4);
      } else {
        for (let k = 0; k < tw - 12; k += 4) { t.r(lx + k, ly, 2, 1, tom(cor, 3)); t.r(lx + k, ly + 13, 2, 1, tom(cor, 3)); }
        texto(t, '+ VAGA LIVRE', lx + 20, ly + 4, tom(cor, 3));
      }
    }
    const by = ty + 97;
    if (botao) { t.r(x + 6, by, tw - 12, 11, TINTA); t.r(x + 7, by + 1, tw - 14, 9, tom(cor, 1)); t.r(x + 7, by + 1, tw - 14, 1, tom(cor, 0)); texto(t, botao, x + 18, by + 2, '#ffffff'); }
    else texto(t, 'VOCE ESTA AQUI', x + 27, by + 2, tom(cor, 0));
  };
  time(ix, 'TIME VERMELHO', 'vermelho', '#2a1418', [{ nome: 'LEONARDOFRANCHI', voce: true, dono: true }, { nome: 'ANA_BEATRIZ_2010' }]);
  time(ix + iw - tw, 'TIME AZUL', 'azul', '#141c2e', [{ nome: 'XX_DRAGONSLAYER' }, { nome: 'LEO' }], 'ENTRAR NESTE TIME');
  t.colar(I.espadas, ix + Math.floor(iw / 2) - 8, ty + 46);

  // rodapé: a regra da partida no meio, sair à esquerda e o botão grande de começar à direita
  const ry = ty + th + 5;
  t.r(ix, ry, 44, 16, TINTA); t.r(ix + 1, ry + 1, 42, 14, tom('roxo', 3)); texto(t, 'SAIR', ix + 10, ry + 5, '#ffffff');
  texto(t, 'VENCE COM 3 BANDEIRAS', ix + 54, ry + 5, tom('ouro', 0));
  const cx = ix + iw - 110;
  t.r(cx, ry - 2, 110, 20, TINTA); t.r(cx + 1, ry - 1, 108, 18, tom('laranja', 1)); t.r(cx + 1, ry - 1, 108, 2, tom('laranja', 0)); t.r(cx + 1, ry + 15, 108, 2, tom('laranja', 2));
  t.colar(I.espadas, cx + 4, ry); texto(t, 'COMECAR PARTIDA', cx + 22, ry + 5, '#ffffff');

  // o seu boneco, na cor do seu time, ao lado do painel
  const heroi = quadrosDe({ ...LOOK, time: 'vermelho' }).quadros['direita-parado-0'];
  t.colar(heroi, 50, CHAO + 8 - heroi.h);
  t.colar(T['deco-cristal'], 372, CHAO + 14); t.colar(T['deco-cogumelo'], 28, CHAO + 18);
  return t;
}

export default function () {
  const P = { piso: piso(), parede: parede(), rodape: rodape(), mesa: mesa(), quadro: quadro(), estante: estante(), fachada: fachada(), moldura: moldura(), poste: poste() };
  for (let q = 0; q < 4; q++) { P[`porta-${q}`] = porta(q); P[`tocha-${q}`] = tocha(q); }
  const n = (nome) => [0, 1, 2, 3].map((q) => `${nome}-${q}`);
  return [
    { nome: 'cenarios/menu', quadros: P, animacoes: { porta: n('porta'), tocha: n('tocha') }, ancora: { x: 0, y: 0 }, colunas: 4, zoomPrevia: 4, fps: 8 },
    // A moldura sozinha num arquivo: o CSS usa a imagem inteira como borda esticável (border-image).
    { nome: 'cenarios/moldura', quadros: { moldura: P.moldura }, animacoes: {}, ancora: { x: 0, y: 0 }, colunas: 1, zoomPrevia: 4 },
    { previa: 'cena-menu-casa', tela: cenaCasa(P), zoom: 4 },
    { previa: 'cena-menu-sala', tela: cenaSala(P), zoom: 3 },
  ];
}
