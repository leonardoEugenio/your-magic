// =====================================================================
//  ÁREA DE EXTRAÇÃO (be51): o círculo azul brilhante do evento da mineradora.
//  Quadro de 144 x 144, âncora no centro: raio do anel = 64 px = 4 células de 16 px (CIRCLE_RADIUS),
//  com 8 px de folga para o brilho e os losangos. O jogo põe o centro no meio da mineradora 2 x 2.
//  4 quadros em loop a 8 fps: quatro faíscas correm pelo anel e as ondas do chão andam para fora.
//  É luz: sem contorno, tons da rampa `magia` pintados à mão (o "pulsar" e o piscar ficam no jogo, por alpha).
// =====================================================================
import { Tela, tom } from '../../kit/pixel.mjs';

const S = 144, C = S / 2, R = 64, N = 4;
const M = (i) => tom('magia', i);
const rgba = (hexCor, a) => {
  const n = parseInt(hexCor.slice(1), 16);
  return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`;
};

// Distância do meio do pixel (x, y) ao centro do círculo.
const dist = (x, y) => Math.hypot(x + 0.5 - C, y + 0.5 - C);

// Losango de "mira" nos pontos cardeais: dois chevrons, apontando para dentro do círculo.
function losango(t, cx, cy) {
  const r = 7;
  for (let i = -r; i <= r; i++) {
    const w = r - Math.abs(i);
    for (let j = -w; j <= w; j++) {
      const borda = Math.abs(i) + Math.abs(j);
      let c = rgba(M(3), 0.85);                       // fundo azul-escuro
      if (borda >= r) c = M(0);                       // contorno claro de fora
      else if (borda === r - 1) c = M(2);
      else if (borda === r - 3) c = M(1);             // chevron de dentro
      t.p(cx + i, cy + j, c);
    }
  }
  for (const [dx, dy] of [[0, 0], [-1, 0], [1, 0], [0, -1], [0, 1]]) t.p(cx + dx, cy + dy, dx || dy ? M(1) : '#ffffff');
}

function quadro(q) {
  const t = new Tela(S, S);
  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      const d = dist(x, y);
      if (d > R + 4) continue;
      // Anel: miolo quase branco, borda em ciano, brilho largo apagando dos dois lados.
      if (d >= R - 0.5 && d < R + 0.5) t.p(x, y, M(0));
      else if (d >= R - 1.5 && d < R + 1.5) t.p(x, y, M(1));
      else if (d >= R - 3 && d < R + 3) t.p(x, y, rgba(M(2), 0.55));
      else if (d >= R + 3) t.p(x, y, rgba(M(3), 0.3));
      else if (d >= R - 6) t.p(x, y, rgba(M(2), 0.22));
      else {
        // Chão tingido de azul, um pouco mais forte perto do anel.
        let a = 0.1 + 0.08 * (d / R);
        // Ondas fracas saindo da máquina (andam 4 px por quadro, a cada 16 px uma).
        const onda = (d - q * 4 + 64) % 16;
        if (d > 18 && onda < 1) a += 0.12;
        t.p(x, y, rgba(M(1), Math.round(a * 100) / 100));
      }
    }
  }
  // Faíscas: quatro, a 90° uma da outra, andando 1/16 de volta por quadro (o loop emenda sem pulo), com rastro.
  for (const base of [0, 0.5, 1, 1.5].map((k) => k * Math.PI)) {
    for (let k = 0; k < 4; k++) {
      const ang = base + (q / N) * (Math.PI / 2) - k * 0.035;
      const x = Math.floor(C + Math.cos(ang) * R), y = Math.floor(C + Math.sin(ang) * R);
      t.p(x, y, k === 0 ? '#ffffff' : M(0));
      if (k === 0) for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1], [-2, 0], [2, 0], [0, -2], [0, 2]]) t.p(x + dx, y + dy, Math.abs(dx + dy) === 2 ? M(1) : '#ffffff');
    }
  }
  losango(t, C, C - R); losango(t, C, C + R - 1); losango(t, C - R, C); losango(t, C + R - 1, C);
  return t;
}

export default function () {
  const quadros = {};
  for (let q = 0; q < N; q++) quadros[`area-extracao-${q}`] = quadro(q);
  return [{ nome: 'efeitos/area-extracao', quadros, animacoes: { 'area-extracao': Object.keys(quadros) }, ancora: { x: 0.5, y: 0.5 }, colunas: 4, zoomPrevia: 3, fps: 8 }];
}
