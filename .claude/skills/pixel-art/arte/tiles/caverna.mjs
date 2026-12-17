// =====================================================================
//  TILES DA CAVERNA: 16 x 16, sem contorno, emendam sem costura.
//  Mesmos casos do app/lib/tile-art.ts:
//    chao-0..3          chão (4 variações; escolha pela posição: (x*7 + y*13) % 4)
//    chao-sombra        chão com parede logo acima (sombra da parede)
//    parede             parede vista de cima (miolo da massa de pedra)
//    parede-frente      parede com chão logo abaixo: topo + face de tijolo (profundidade)
//    parede-borda       parede com chão logo acima: filete claro no alto
//    parede-borda-frente  os dois
//    rocha, rocha-frente  a rocha escura da borda do mapa
//    parede-rachada     sobreposição de rachadura (parede que levou golpe)
//    escuro-rachado-1..4  rachaduras do bloco escuro, uma por estágio de vida perdida (cada uma contém a anterior)
//  Enfeites (sobrepostos ao chão, fundo transparente): deco-cristal, deco-cogumelo, deco-ossos, deco-pedras
// =====================================================================
import { Tela, sprite, sorte, tom, base, PALETA, sombraChao, novaRampa } from '../../kit/pixel.mjs';
import { veiosMinecraft } from '../../kit/minerio.mjs';

// zona do meio do mapa (pedra cinza-azulada escura); o minério industrial (manchas azuis na pedra) vem de kit/minerio.mjs
novaRampa('pedraEscura', ['#2f3d4f', '#1b2430', '#121923', '#0b1018']);

const S = 16;

// chão: tom base, salpicado claro/escuro e 1 ou 2 pedrinhas (a pedrinha não encosta na borda: emenda limpa)
function chao(semente) {
  const t = new Tela(S, S), r = sorte(semente);
  t.r(0, 0, S, S, tom('chao', 1));
  for (let i = 0; i < 14; i++) t.p(Math.floor(r() * S), Math.floor(r() * S), r() < 0.5 ? tom('chao', 0) : tom('chao', 2));
  // manchas maiores, bem sutis
  for (let i = 0; i < 2; i++) { const x = 2 + Math.floor(r() * 11), y = 2 + Math.floor(r() * 11); t.r(x, y, 2, 1, tom('chao', 2)); t.r(x + 1, y + 1, 2, 1, tom('chao', 2)); }
  const n = 1 + Math.floor(r() * 2);
  for (let i = 0; i < n; i++) {
    const x = 2 + Math.floor(r() * 11), y = 2 + Math.floor(r() * 11), w = 2 + Math.floor(r() * 2);
    t.r(x, y + 1, w, 1, tom('chao', 3));             // sombrinha
    t.r(x, y, w, 1, tom('pedra', 2)); t.p(x, y, tom('pedra', 1));
  }
  return t;
}

// tijolos da face: fiadas de 4 px, junta desencontrada
function tijolos(t, y0, y1, P = 'pedra', semente = 3) {
  const r = sorte(semente);
  for (let y = y0, fila = 0; y < y1; y += 4, fila++) {
    const off = fila % 2 ? 4 : 0;
    for (let x = -off; x < S; x += 8) {
      const x0 = Math.max(0, x), x1 = Math.min(S, x + 8), h = Math.min(4, y1 - y);
      t.r(x0, y, x1 - x0, h, tom(P, 2));
      t.r(x0, y, x1 - x0, 1, tom(P, 3));              // argamassa em cima
      if (x >= 0) t.r(x, y, 1, h, tom(P, 3));         // junta vertical
      if (h > 2) t.r(x0 + 1, y + 1, x1 - x0 - 1, 1, misturaTom(P));
      if (r() < 0.35) t.p(x0 + 2 + Math.floor(r() * 4), y + 2, tom(P, 3));   // falha na pedra
    }
  }
}
const misturaTom = (P) => tom(P, 1);

// topo da parede: lajes de 8x8 com luz em cima/esquerda e sombra embaixo/direita
function topo(t, P = 'pedra', semente = 5, y1 = S) {
  const r = sorte(semente);
  t.r(0, 0, S, y1, tom(P, 1));
  // lajes de 8x8 em fiada desencontrada (a de baixo anda meio bloco): parece pedra assentada, não azulejo
  for (let by = 0, fila = 0; by < y1; by += 8, fila++) for (let bx = fila % 2 ? -4 : 0; bx < S; bx += 8) {
    const h = Math.min(8, y1 - by);
    const L = (x, y, w, hh, c) => { const x0 = Math.max(0, x), x1 = Math.min(S, x + w); if (x1 > x0) t.r(x0, y, x1 - x0, hh, c); };
    L(bx, by, 8, 1, tom(P, 0)); L(bx, by, 1, h, tom(P, 0));
    L(bx, by + h - 1, 8, 1, tom(P, 2)); L(bx + 7, by, 1, h, tom(P, 2));
    L(bx + 7, by, 1, 1, tom(P, 1)); L(bx, by + h - 1, 1, 1, tom(P, 1));
    if (r() < 0.6) { const x = bx + 2 + Math.floor(r() * 3), y = by + 2 + Math.floor(r() * 3); L(x, y, 1, 1, tom(P, 2)); L(x + 1, y, 1, 1, tom(P, 0)); }
  }
}

function parede({ frente = false, borda = false, P = 'pedra', semente = 5 } = {}) {
  const t = new Tela(S, S), alturaTopo = frente ? 6 : S;
  topo(t, P, semente, alturaTopo);
  if (frente) {
    t.r(0, 6, S, 1, tom(P, 0));                        // quina iluminada
    tijolos(t, 7, S, P, semente);
    t.r(0, S - 1, S, 1, tom(P, 3));                    // pé da parede
  }
  if (borda) { t.r(0, 0, S, 1, tom(P, 0)); t.r(0, 1, S, 1, tom(P, 1)); }
  return t;
}

// piso de pedra das casas (be61): lajes cinza-azuladas de tamanhos diferentes. O rejunte fica em cima e à
// esquerda de cada laje, então um tile emenda no outro sem costura.
novaRampa('lajeCasa', ['#3a3848', '#2f2d3b', '#282633', '#1c1a26']);
const LAJES = [
  [[0, 0, 9, 8], [9, 0, 7, 8], [0, 8, 6, 8], [6, 8, 10, 8]],
  [[0, 0, 7, 8], [7, 0, 9, 8], [0, 8, 11, 8], [11, 8, 5, 8]],
  [[0, 0, 16, 5], [0, 5, 8, 11], [8, 5, 8, 6], [8, 11, 8, 5]],
  [[0, 0, 10, 11], [10, 0, 6, 6], [10, 6, 6, 5], [0, 11, 16, 5]],
];
function pisoCasa(n) {
  const t = new Tela(S, S), r = sorte(101 + n);
  t.r(0, 0, S, S, tom('lajeCasa', 3));
  for (const [x, y, w, h] of LAJES[n]) {
    t.r(x + 1, y + 1, w - 1, h - 1, tom('lajeCasa', r() < 0.5 ? 1 : 2));
    t.r(x + 1, y + 1, w - 2, 1, tom('lajeCasa', 0));                       // quina que a luz pega
    if (w > 4 && h > 4) { const px = x + 2 + Math.floor(r() * (w - 4)), py = y + 3 + Math.floor(r() * (h - 4)); t.p(px, py, tom('lajeCasa', 3)); }
  }
  return t;
}
function pisoCasaSombra() {
  const t = pisoCasa(0);
  for (let x = 0; x < S; x++) { t.p(x, 0, 'rgba(8,4,16,0.55)'); t.p(x, 1, 'rgba(8,4,16,0.45)'); t.p(x, 2, 'rgba(8,4,16,0.3)'); if (x % 2) t.p(x, 3, 'rgba(8,4,16,0.2)'); }
  return t;
}

function chaoSombra() {
  const t = chao(91);
  for (let x = 0; x < S; x++) { t.p(x, 0, 'rgba(14,6,24,0.55)'); t.p(x, 1, 'rgba(14,6,24,0.45)'); t.p(x, 2, 'rgba(14,6,24,0.3)'); if (x % 2) t.p(x, 3, 'rgba(14,6,24,0.2)'); }
  return t;
}

function rachadura() {
  const t = new Tela(S, S), c = PALETA.pedra[3], c2 = '#120a1a';
  [[7, 2], [7, 3], [8, 4], [8, 5], [7, 6], [9, 6], [10, 7], [6, 7], [5, 8], [10, 8], [11, 9], [5, 9]].forEach(([x, y]) => t.p(x, y, c2));
  [[8, 2], [9, 4], [8, 6], [11, 7], [6, 8]].forEach(([x, y]) => t.p(x, y, c));
  return t;
}

// Rachaduras do bloco escuro (5 de vida): 4 estágios. Cada estágio soma um trecho ao anterior,
// então a rachadura cresce a partir do mesmo ponto. Fenda em tinta quase preta e um filete claro
// logo abaixo/à direita (a borda da pedra que a luz de cima pega).
const FENDA_ESCURA = [
  // 1: um corte curto no alto do bloco
  [[6, 3], [7, 4], [7, 5], [8, 6]],
  // 2: desce até o meio e abre um galho pra esquerda
  [[8, 7], [9, 8], [5, 3], [4, 2], [9, 9]],
  // 3: atravessa o bloco e solta um galho pra direita
  [[10, 9], [10, 10], [11, 11], [9, 10], [8, 11], [10, 6], [11, 5], [12, 5]],
  // 4: estilhaçado, fendas chegando quase às bordas
  [[12, 12], [12, 13], [7, 12], [6, 13], [5, 13], [3, 2], [13, 4], [3, 8], [4, 8], [5, 7], [6, 7], [7, 7], [11, 14]],
];
// Borda da pedra que a luz pega, logo à direita de cada pixel da fenda (mais clara que o topo do bloco, pra ler de longe).
const FENDA_LUZ = '#4f6378';

function rachaduraEscura(estagio) {
  const t = new Tela(S, S), tinta = '#05080c';
  const fenda = FENDA_ESCURA.slice(0, estagio).flat();
  const escuro = new Set(fenda.map(([x, y]) => `${x},${y}`));
  fenda.forEach(([x, y]) => { if (x + 1 < S && !escuro.has(`${x + 1},${y}`)) t.p(x + 1, y, FENDA_LUZ); });
  fenda.forEach(([x, y]) => t.p(x, y, tinta));
  return t;
}

// ---- enfeites (com contorno, fundo transparente)
const decoCristal = () => sprite(S, S, (t) => {
  t.poli([[4, 13], [5, 6], [7, 3], [8, 7], [8, 13]], base('cristal'));
  t.poli([[8, 13], [9, 8], [11, 6], [12, 9], [12, 13]], base('cristal'));
  t.poli([[2, 13], [3, 10], [5, 10], [5, 13]], base('cristal'));
  t.r(6, 5, 1, 4, tom('cristal', 0)); t.r(10, 8, 1, 3, tom('cristal', 0));
  t.r(2, 13, 11, 2, base('rocha'));
}, { pontilhado: true, depois: (t) => { t.p(7, 4, '#ffffff'); t.p(11, 7, '#ffffff'); } });

const decoCogumelo = () => sprite(S, S, (t) => {
  t.r(5, 9, 2, 4, base('osso')); t.e(6, 8, 3.5, 2.5, base('magia'));
  t.r(10, 10, 2, 3, base('osso')); t.e(11, 9.5, 2.5, 2, base('magia'));
  t.p(5, 7, '#ffffff'); t.p(10, 9, '#ffffff');
}, { depois: (t) => sombraChao(t, 8, 13.5, 6, 1.5) });

const decoOssos = () => sprite(S, S, (t) => {
  t.e(6, 8, 3.5, 3, base('osso')); t.r(4, 10, 5, 2, base('osso'));
  t.r(5, 8, 1, 1, '#2a1c2a'); t.r(7, 8, 1, 1, '#2a1c2a'); t.p(5, 11, '#2a1c2a'); t.p(7, 11, '#2a1c2a');
  t.linha(9, 12, 13, 10, base('osso')); t.p(13, 9, base('osso')); t.p(14, 10, base('osso'));
}, { depois: (t) => sombraChao(t, 8, 13, 6, 1.4) });

const decoPedras = () => sprite(S, S, (t) => {
  t.e(5, 10, 3, 2.2, base('pedra')); t.e(10.5, 11, 2.2, 1.6, base('pedra')); t.e(9, 7, 1.6, 1.2, base('pedra'));
}, { depois: (t) => sombraChao(t, 7.5, 12.5, 6, 1.4) });

// minério industrial: um bloco próprio (pedra + manchas azuis na mesma textura), estilo Minecraft. Um quadro para cada caso
// de borda da pedra (topo, com borda clara, face de tijolo) e para cada pedra (parede roxa e pedra escura do meio).
function minerio(P, variante, { frente = false, borda = false } = {}) {
  const semente = P === 'pedra' ? 5 : 13;
  return veiosMinecraft(parede({ P, frente, borda, semente }), variante);
}
function blocosMinerio() {
  const quadros = {};
  for (const [nome, P] of [['minerio', 'pedra'], ['minerio-escuro', 'pedraEscura']]) for (const v of [0, 1]) {
    quadros[`${nome}-${v}`] = minerio(P, v);
    quadros[`${nome}-${v}-borda`] = minerio(P, v, { borda: true });
    quadros[`${nome}-${v}-frente`] = minerio(P, v, { frente: true });
    quadros[`${nome}-${v}-borda-frente`] = minerio(P, v, { frente: true, borda: true });
  }
  return quadros;
}

// minerador: máquina de aço com esteira e broca dourada, em cima do chão
function minerador() {
  const maq = sprite(S, S, (t) => {
    t.r(2, 12, 12, 3, base('calca'));
    t.r(2, 3, 12, 9, base('metal'));
    t.r(2, 3, 12, 2, tom('metal', 0));
    t.r(5, 6, 3, 3, base('rocha'));
    t.r(10, 6, 2, 2, base('laranja'));
    t.poli([[6, 12], [10, 12], [9, 15], [7, 15]], base('ouro'));
  }, { luz: 'cima' });
  const t = chao(61); t.colar(maq, 0, 0);
  return t;
}

export const TILES = () => ({
  'chao-0': chao(11), 'chao-1': chao(23), 'chao-2': chao(37), 'chao-3': chao(53), 'chao-sombra': chaoSombra(),
  'piso-casa-0': pisoCasa(0), 'piso-casa-1': pisoCasa(1), 'piso-casa-2': pisoCasa(2), 'piso-casa-3': pisoCasa(3), 'piso-casa-sombra': pisoCasaSombra(),
  parede: parede(), 'parede-frente': parede({ frente: true }), 'parede-borda': parede({ borda: true }), 'parede-borda-frente': parede({ frente: true, borda: true }),
  rocha: parede({ P: 'rocha', semente: 9 }), 'rocha-frente': parede({ P: 'rocha', frente: true, semente: 9 }),
  'parede-rachada': rachadura(),
  escuro: parede({ P: 'pedraEscura', semente: 13 }), 'escuro-frente': parede({ P: 'pedraEscura', frente: true, semente: 13 }),
  'escuro-borda': parede({ P: 'pedraEscura', borda: true, semente: 13 }), 'escuro-borda-frente': parede({ P: 'pedraEscura', frente: true, borda: true, semente: 13 }),
  'escuro-rachado-1': rachaduraEscura(1), 'escuro-rachado-2': rachaduraEscura(2), 'escuro-rachado-3': rachaduraEscura(3), 'escuro-rachado-4': rachaduraEscura(4),
  ...blocosMinerio(), minerador: minerador(),
  'deco-cristal': decoCristal(), 'deco-cogumelo': decoCogumelo(), 'deco-ossos': decoOssos(), 'deco-pedras': decoPedras(),
});

export default function () {
  return [{ nome: 'tiles/caverna', quadros: TILES(), ancora: { x: 0, y: 0 }, colunas: 8, zoomPrevia: 8 }];
}
