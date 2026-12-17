// =====================================================================
//  MORTE: a nuvem de fumaça que cobre o boneco quando ele cai, antes de a lápide aparecer.
//  morte-0..4   32 x 32, âncora nos pés (16, 28). Toca uma vez: estalo, nuvem que abre, nuvem cheia com
//               uma alminha subindo, nuvem se desfazendo em pontilhado, últimos fiapos.
//  É fumaça clara (rampa `tecidoBranco`, lilás como a poeira do machado): sem contorno, luz de cima.
//  O jogo faz o resto em código: o boneco encolhe e some atrás da nuvem e a lápide cai e quica.
// =====================================================================
import { Tela, tom, BAYER4 } from '../../kit/pixel.mjs';

const S = 32, PES = { x: 16, y: 28 };
const BRANCO = '#ffffff';
const A = (i) => tom('tecidoBranco', i);
const bayer = (x, y) => BAYER4[y & 3][x & 3];

// Bolotas da nuvem: posição a partir dos pés, raio cheio e para onde escorrem ao se desfazer.
const BOLOTAS = [
  { x: 0, y: -9, raio: 7, vx: 0, vy: -1.2 },
  { x: -7, y: -5, raio: 5.5, vx: -1.4, vy: -0.4 },
  { x: 7, y: -5, raio: 5.5, vx: 1.4, vy: -0.4 },
  { x: -4, y: -14, raio: 4.5, vx: -0.8, vy: -1.4 },
  { x: 5, y: -15, raio: 4, vx: 0.9, vy: -1.5 },
  { x: -10, y: -1, raio: 3.5, vx: -1.8, vy: 0 },
  { x: 10, y: -1, raio: 3.5, vx: 1.8, vy: 0 },
];
// Por quadro: tamanho da nuvem (fração do raio), quanto as bolotas já escorreram e quanto falta pintar (pontilhado).
const PASSOS = [
  { tamanho: 0.45, anda: 0, cheio: 16 },
  { tamanho: 0.85, anda: 0, cheio: 16 },
  { tamanho: 1, anda: 1, cheio: 16 },
  { tamanho: 0.95, anda: 2.5, cheio: 9 },
  { tamanho: 0.8, anda: 4, cheio: 4 },
];

function morte(q) {
  const t = new Tela(S, S);
  const { tamanho, anda, cheio } = PASSOS[q];
  for (const b of BOLOTAS) {
    const cx = PES.x + b.x + b.vx * anda, cy = PES.y + b.y + b.vy * anda, raio = b.raio * tamanho;
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      const d = Math.hypot(x + 0.5 - cx, y + 0.5 - cy);
      if (d > raio || bayer(x, y) >= cheio) continue;
      const alto = y + 0.5 < cy - raio * 0.25;          // luz de cima
      const borda = d > raio - 1.2 && y + 0.5 > cy;     // sombra na barriga da bolota
      t.p(x, y, borda ? A(2) : alto ? BRANCO : A(1));
    }
  }
  if (q === 0) { t.r(PES.x - 4, PES.y - 10, 8, 2, BRANCO); t.r(PES.x - 1, PES.y - 14, 2, 10, BRANCO); }   // estalo
  if (q >= 2) {                                          // alminha subindo: um fiapo branco com dois olhinhos
    const y = PES.y - 20 - (q - 2) * 3;
    if (q < 4) { t.r(PES.x - 2, y, 4, 4, BRANCO); t.p(PES.x - 1, y + 1, A(3)); t.p(PES.x + 1, y + 1, A(3)); t.p(PES.x - 1, y + 4, BRANCO); t.p(PES.x + 1, y + 5, BRANCO); }
    else { t.p(PES.x - 1, y, A(1)); t.p(PES.x + 1, y + 2, A(1)); }
  }
  return t;
}

export default function () {
  const quadros = {};
  for (let q = 0; q < 5; q++) quadros[`morte-${q}`] = morte(q);
  return [{ nome: 'efeitos/morte', quadros, animacoes: { morte: Object.keys(quadros) }, ancora: { x: PES.x / S, y: PES.y / S }, colunas: 5, zoomPrevia: 8, fps: 12 }];
}
