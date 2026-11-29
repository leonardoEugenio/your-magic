// =====================================================================
//  CONSTRUÇÕES DO TIME (uma folha por time). Cabem num tile de 16 x 16 (âncora no canto de cima),
//  menos a bandeira, que é alta (16 x 24, âncora nos pés) e tremula (4 quadros).
//    muro, portao, parede-casa, porta (cada um e a versão -rachado/-rachada), escada, tapete, telhado,
//    bandeira-0..3 (animação "bandeira")
// =====================================================================
import { sprite, Tela, base, tom, TINTA, sombraChao, novaRampa } from '../../kit/pixel.mjs';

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

// porta: moldura dourada, tábuas escuras, verga do time e lanternas acesas nos cantos (a entrada se acha de longe)
function porta(time, rachado) {
  return sprite(S, S, (t) => {
    t.r(1, 1, 14, 14, base('ouro'));
    t.r(3, 3, 10, 12, base('couro'));
    t.r(3, 3, 10, 2, base(time));
    t.r(7, 5, 1, 10, tom('couro', 3));
    t.r(10, 9, 2, 2, base('ouro'));
  }, { tintaContorno: '#1c1326', depois: (t) => {
    for (const [x, y] of [[1, 1], [13, 1], [1, 13], [13, 13]]) { t.r(x, y, 2, 2, tom('fogo', 0)); t.p(x, y, '#ffffff'); }
    if (rachado) RACHA(t, [[5, 6], [6, 7], [6, 9], [7, 10], [7, 12], [9, 7], [9, 8]]);
  } });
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

// tapete na frente da porta (sobre o chão): borda do time, miolo claro
const tapete = (time) => sprite(S, S, (t) => {
  t.r(1, 3, 14, 10, base(time));
  t.r(3, 5, 10, 6, base('osso'));
  t.r(6, 6, 4, 4, base(time));
}, { tintaContorno: '#1c1326', luz: 'cima' });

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
      escada: escada(), tapete: tapete(time), telhado: telhado(time),
    };
    // a bandeira é mais alta: entra numa tela 16x24 junto com as outras pra a folha ficar arrumada
    const ancoras = {};
    for (let f = 0; f < 4; f++) { quadros[`bandeira-${f}`] = bandeira(time, f); ancoras[`bandeira-${f}`] = { x: 0.3, y: 1 }; }
    return { nome: `construcoes/base-${time}`, quadros, ancora: { x: 0, y: 0 }, ancoras, animacoes: { bandeira: [0, 1, 2, 3].map((f) => `bandeira-${f}`) }, fps: 6, colunas: 8, zoomPrevia: 8 };
  });
}
export { Tela };
