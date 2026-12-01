// =====================================================================
//  BOLHAS DE CURA (be40): bolhas verdes que sobem em volta do boneco e estouram, enquanto ele se cura.
//  Quadro de 16 x 24 (o mesmo do boneco), fundo transparente, âncora nos pés {x: 0.5, y: 1}:
//  o jogo desenha por cima do boneco, na mesma posição. 8 quadros em loop a 12 fps.
//  Cada bolha vive 8 quadros (nasce embaixo, sobe crescendo, estoura no alto e vira 4 pingos);
//  as bolhas começam em quadros diferentes, então o loop emenda sem pulo.
//  É luz: sem contorno, tons da rampa `verde` pintados à mão (veneno/cura = verde).
// =====================================================================
import { Tela, tom } from '../../kit/pixel.mjs';

const W = 16, H = 24, N = 8;
const V = (i) => tom('verde', i);
const BRANCO = '#ffffff';
const MIOLO = 'rgba(95,192,74,0.35)';             // dentro da bolha: verde translúcido

// x da coluna, quadro em que nasce, y onde nasce, tamanho máximo (1 a 4) e quanto sobe por quadro.
// As grandes ficam nas laterais (o boneco ocupa o meio); as pequenas passam na frente dele.
const BOLHAS = [
  { x: 0, nasce: 0, y: 20, max: 4, sobe: 3 },
  { x: 12, nasce: 3, y: 19, max: 4, sobe: 3 },
  { x: 2, nasce: 5, y: 21, max: 3, sobe: 3 },
  { x: 12, nasce: 7, y: 21, max: 3, sobe: 2 },
  { x: 6, nasce: 2, y: 20, max: 2, sobe: 2 },
  { x: 9, nasce: 6, y: 18, max: 1, sobe: 2 },
];

// Bolha de tamanho s (1 a 4) com o canto de cima/esquerda em (x, y). Só tons claros: tem que brilhar
// por cima da roupa do boneco, não parecer sujeira.
function bolha(t, x, y, s) {
  if (s === 1) { t.p(x, y, V(0)); return; }
  if (s === 2) { t.r(x, y, 2, 2, V(1)); t.p(x, y, BRANCO); return; }
  const f = s - 1;                                   // última linha/coluna
  for (let i = 1; i < f; i++) {                      // anel com os cantos abertos
    t.p(x + i, y, V(0)); t.p(x + i, y + f, V(1));
    t.p(x, y + i, V(1)); t.p(x + f, y + i, V(1));
    for (let j = 1; j < f; j++) t.p(x + i, y + j, MIOLO);
  }
  t.p(x + 1, y + 1, BRANCO);                         // brilho em cima à esquerda
}

// Estouro: idade 6 = cruz de pingos claros em volta do centro; idade 7 = pingos na diagonal, mais longe, apagando.
function estouro(t, cx, cy, idade, max) {
  const d = max >= 3 ? 2 : 1;
  if (idade === 6) {
    for (const [dx, dy] of [[0, -d], [0, d], [-d, 0], [d, 0]]) t.p(cx + dx, cy + dy, V(0));
    t.p(cx, cy, BRANCO);
  } else if (max >= 3) {
    for (const [dx, dy] of [[-2, -2], [2, -2], [-2, 2], [2, 2]]) t.p(cx + dx, cy + dy, V(1));
  }
}

function quadro(q) {
  const t = new Tela(W, H);
  for (const b of BOLHAS) {
    const idade = (q - b.nasce + N) % N;
    const y = b.y - idade * b.sobe;
    const balanca = idade % 4 === 1 ? 1 : idade % 4 === 3 ? -1 : 0;   // sobe em zigue-zague leve
    const x = Math.max(0, Math.min(W - b.max, b.x + balanca));
    if (idade < 6) {
      const s = Math.min(b.max, 1 + idade);                           // cresce enquanto sobe
      bolha(t, x, y + (b.max - s), s);
    } else {
      const ultimoY = b.y - 5 * b.sobe;                               // estoura onde a bolha estava
      estouro(t, x + Math.floor(b.max / 2), ultimoY + Math.floor(b.max / 2), idade, b.max);
    }
  }
  return t;
}

export default function () {
  const quadros = {};
  for (let q = 0; q < N; q++) quadros[`bolhas-cura-${q}`] = quadro(q);
  const animacoes = { 'bolhas-cura': Object.keys(quadros) };
  return [{ nome: 'efeitos/bolhas-cura', quadros, animacoes, ancora: { x: 0.5, y: 1 }, colunas: 8, zoomPrevia: 10, fps: 12 }];
}
