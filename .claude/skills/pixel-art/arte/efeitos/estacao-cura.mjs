// =====================================================================
//  ESTAÇÃO DE CURA (be61): chão da casa, não bloqueia nada. Quadros de 24 x 24, âncora no centro
//  (a peça passa um pouco do tile de 16 x 16).
//    estacao-quebrada  -> a laje de pedra rachada, com a cruz apagada e escombros
//    estacao-cura-0..3 -> o círculo verde no chão com a cruz médica (animação "estacao-cura", 6 fps):
//                         quatro faíscas correm pelo anel e uma onda anda do meio para fora.
//  O círculo pronto é luz: sem contorno, tons da rampa `verde` pintados à mão.
// =====================================================================
import { sprite, Tela, base, tom, TINTA, novaRampa } from '../../kit/pixel.mjs';

novaRampa('laje', ['#d3cfe8', '#8d87a8', '#635e7e', '#403c58']);

const S = 24, C = S / 2, N = 4;
const V = (i) => tom('verde', i);
const rgba = (hexCor, a) => {
  const n = parseInt(hexCor.slice(1), 16);
  return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`;
};

// Distância do meio do pixel (x, y) ao centro do quadro.
const dist = (x, y) => Math.hypot(x + 0.5 - C, y + 0.5 - C);

// A cruz médica no centro: dois braços de 4 px de largura por 12 de comprimento.
const BRACOS = [[10, 6, 4, 12], [6, 10, 12, 4]];
function cruz(t, borda, miolo) {
  for (const [x, y, w, h] of BRACOS) t.r(x - 1, y - 1, w + 2, h + 2, borda);
  for (const [x, y, w, h] of BRACOS) t.r(x, y, w, h, miolo);
}

function pronta(q) {
  const t = new Tela(S, S);
  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      const d = dist(x, y);
      if (d >= 12) continue;
      if (d >= 11) t.p(x, y, rgba(V(2), 0.4));              // brilho de fora
      else if (d >= 10) t.p(x, y, V(0));                    // anel: fio claro por fora
      else if (d >= 9) t.p(x, y, V(1));
      else t.p(x, y, rgba(V(1), Math.floor(d) === 5 + q ? 0.65 : 0.3));   // chão verde e a onda
    }
  }
  cruz(t, V(3), '#ffffff');
  // faíscas: quatro, a 90° uma da outra, andando 1/4 de um quarto de volta por quadro (o loop emenda sem pulo)
  for (let k = 0; k < 4; k++) {
    const ang = (k + q / N) * (Math.PI / 2);
    const x = Math.floor(C + Math.cos(ang) * 10), y = Math.floor(C + Math.sin(ang) * 10);
    for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) t.p(x + dx, y + dy, V(0));
    t.p(x, y, '#ffffff');
  }
  return t;
}

function quebrada() {
  return sprite(S, S, (t) => {
    t.e(C, C, 10, 10, base('laje'));
    t.apagar(17, 3, 5, 4); t.apagar(19, 7, 3, 2);            // um pedaço da borda se foi
    t.r(1, 18, 4, 3, base('laje')); t.r(19, 19, 3, 3, base('laje')); t.r(20, 2, 2, 2, base('laje'));   // escombros
  }, { tintaContorno: '#1c1326', depois: (t) => {
    cruz(t, tom('laje', 3), tom('verde', 3));                 // a cruz apagada
    // a rachadura que atravessa a laje, com um galho
    const racha = [[5, 4], [6, 6], [8, 7], [9, 9], [11, 11], [11, 13], [13, 14], [14, 16], [16, 18], [17, 20]];
    for (let i = 1; i < racha.length; i++) t.linha(...racha[i - 1], ...racha[i], TINTA);
    t.linha(11, 13, 7, 15, TINTA); t.linha(7, 15, 4, 15, tom('laje', 3));
    for (const [x, y] of [[15, 8], [16, 9], [6, 18], [17, 14]]) t.p(x, y, tom('laje', 3));   // lascas
    for (const [x, y] of [[2, 16], [22, 16], [9, 22]]) t.p(x, y, tom('laje', 2));             // cascalho
  } });
}

export default function () {
  const quadros = { 'estacao-quebrada': quebrada() };
  const ligadas = [];
  for (let q = 0; q < N; q++) {
    quadros[`estacao-cura-${q}`] = pronta(q);
    ligadas.push(`estacao-cura-${q}`);
  }
  return [{ nome: 'efeitos/estacao-cura', quadros, animacoes: { 'estacao-cura': ligadas }, ancora: { x: 0.5, y: 0.5 }, colunas: 5, zoomPrevia: 8, fps: 6 }];
}
