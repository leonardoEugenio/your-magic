// =====================================================================
//  CONSTRUÇÕES DO TIME (uma folha por time). Cabem num tile de 16 x 16 (âncora no canto de cima),
//  menos a bandeira, que é alta (16 x 24, âncora nos pés) e tremula (4 quadros).
//    muro, muro-rachado, portao, portao-rachado, bandeira-0..3 (animação "bandeira")
// =====================================================================
import { sprite, Tela, base, tom, TINTA, sombraChao } from '../../kit/pixel.mjs';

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
    const quadros = { muro: muro(time, false), 'muro-rachado': muro(time, true), portao: portao(time, false), 'portao-rachado': portao(time, true) };
    // a bandeira é mais alta: entra numa tela 16x24 junto com as outras pra a folha ficar arrumada
    const ancoras = {};
    for (let f = 0; f < 4; f++) { quadros[`bandeira-${f}`] = bandeira(time, f); ancoras[`bandeira-${f}`] = { x: 0.3, y: 1 }; }
    return { nome: `construcoes/base-${time}`, quadros, ancora: { x: 0, y: 0 }, ancoras, animacoes: { bandeira: [0, 1, 2, 3].map((f) => `bandeira-${f}`) }, fps: 6, colunas: 8, zoomPrevia: 8 };
  });
}
export { Tela };
