// =====================================================================
//  CONSTRUÇÕES DO TIME (uma folha por time). Cabem num tile de 16 x 16 (âncora no canto de cima),
//  menos a bandeira, que é alta (16 x 24, âncora nos pés) e tremula (4 quadros).
//    muro, portao, parede-casa, porta (cada um e a versão -rachado/-rachada), escada, tapete, telhado,
//    bandeira-0..3 (animação "bandeira")
// =====================================================================
import { sprite, Tela, base, tom, TINTA, sombraChao, novaRampa, PALETA } from '../../kit/pixel.mjs';

novaRampa('barro', ['#e0b088', '#b8734f', '#7e4634', '#4a2832']);   // tijolo da casa

const S = 16;

// muro em 3/4: topo de lajes com a faixa do time, face de tijolo claro embaixo
function muro(time, rachado) {
  return sprite(S, S, (t) => {
    t.r(1, 1, 14, 8, base('metal'));                   // topo
    t.r(1, 1, 14, 2, base(time));                      // faixa do time
    t.r(1, 9, 14, 6, tom('metal', 2));                 // face
    for (let y = 9; y < 15; y += 3) { t.r(1, y, 14, 1, tom('metal', 3)); for (let x = (y % 2 ? 4 : 8); x < 15; x += 7) t.r(x, y, 1, 3, tom('metal', 3)); }
    t.r(1, 9, 14, 1, tom('metal', 0));
    t.r(4, 5, 3, 1, tom('metal', 2)); t.r(9, 6, 4, 1, tom('metal', 2));
    if (rachado) { [[6, 3], [7, 4], [7, 5], [8, 6], [9, 7], [8, 8], [8, 10], [9, 11], [9, 12]].forEach(([x, y]) => t.p(x, y, TINTA)); }
  }, { tintaContorno: '#1c1326' });
}

function portao(time, rachado) {
  return sprite(S, S, (t) => {
    t.r(1, 1, 14, 14, base('madeira'));
    for (const x of [5, 10]) t.r(x, 3, 1, 12, tom('madeira', 3));
    t.r(1, 1, 14, 2, base(time));
    t.r(1, 6, 14, 1, tom('metal', 2)); t.r(1, 11, 14, 1, tom('metal', 2));
    for (const x of [3, 8, 13]) { t.p(x, 6, tom('metal', 0)); t.p(x, 11, tom('metal', 0)); }
    t.r(11, 8, 2, 2, base('ouro'));
    if (rachado) { [[4, 4], [5, 5], [5, 7], [6, 8], [6, 9], [7, 10], [7, 12]].forEach(([x, y]) => t.p(x, y, TINTA)); }
  }, { tintaContorno: '#1c1326' });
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
  return ['vermelho', 'azul'].map((time) => {
    const quadros = {
      muro: muro(time, false), 'muro-rachado': muro(time, true), portao: portao(time, false), 'portao-rachado': portao(time, true),
      'parede-casa': paredeCasa(time, false), 'parede-casa-rachada': paredeCasa(time, true), porta: porta(time, false), 'porta-rachada': porta(time, true),
      escada: escada(), tapete: tapete(time, time === 'vermelho' ? 'esquerda' : 'direita'), telhado: telhado(time),
    };
    // a bandeira é mais alta: entra numa tela 16x24 junto com as outras pra a folha ficar arrumada
    const ancoras = {};
    for (let f = 0; f < 4; f++) { quadros[`bandeira-${f}`] = bandeira(time, f); ancoras[`bandeira-${f}`] = { x: 0.3, y: 1 }; }
    return { nome: `construcoes/base-${time}`, quadros, ancora: { x: 0, y: 0 }, ancoras, animacoes: { bandeira: [0, 1, 2, 3].map((f) => `bandeira-${f}`) }, fps: 6, colunas: 8, zoomPrevia: 8 };
  });
}
export { Tela };
