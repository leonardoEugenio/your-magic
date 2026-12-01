// =====================================================================
//  minerio.mjs: o desenho do minério industrial, compartilhado pelo bloco do mapa (arte/tiles/caverna.mjs)
//  e pelo ícone do recurso (arte/itens/itens.mjs), pra os dois serem o mesmo cristal.
//  Um aglomerado de três cristais ciano (faceta clara à esquerda, escura à direita, ponta brilhante),
//  contorno azul-marinho, um halo de luz em volta e duas faíscas.
// =====================================================================
import { novaRampa, tom, sombrear } from './pixel.mjs';

// luz, base, sombra, sombra funda: ciano elétrico que puxa pro azul no escuro (combina com o texto "industrial" da tela)
novaRampa('minerio', ['#e6fdff', '#62e4ff', '#2f9cf0', '#2848b0']);

export const CONTORNO_MINERIO = '#0c1a52';
const HALO = [98, 228, 255];

// Um cristal prismático de ponta: `esq` é o x da coluna da esquerda, `fundo` o y da última linha,
// `larg` e `alt` o tamanho. A ponta tem 2 linhas mais estreitas; a faceta da esquerda pega luz.
function cristal(t, esq, fundo, larg, alt) {
  const topo = fundo - alt + 1, meio = Math.ceil(larg / 2);
  for (let i = 0; i < alt; i++) {
    const y = topo + i, largura = i === 0 ? Math.max(2, larg - 4) : i === 1 ? larg - 2 : larg;
    const x0 = esq + Math.floor((larg - largura) / 2);
    for (let k = 0; k < largura; k++) {
      const x = x0 + k, naEsquerda = x - esq < meio;
      let c = naEsquerda ? tom('minerio', 1) : tom('minerio', 2);
      if (i <= 1) c = naEsquerda ? tom('minerio', 0) : tom('minerio', 1);          // ponta brilhante
      else if (k === 0 && naEsquerda && larg >= 4) c = tom('minerio', 0);        // fio de luz na quina
      else if (i === alt - 1) c = tom('minerio', 3);                              // pé na sombra
      else if (!naEsquerda && x - esq === larg - 1 && larg >= 4) c = tom('minerio', 3);   // quina escura da direita
      t.p(x, y, c);
    }
  }
  // brilho dentro da faceta clara
  if (alt >= 6) { t.p(esq + 1, topo + 3, '#ffffff'); if (alt >= 9) t.p(esq + 1, topo + 4, tom('minerio', 0)); }
}

// Três cristais de tamanhos diferentes: o do fundo primeiro, o maior por último (na frente).
const AGLOMERADOS = [
  [[3, 3, 4], [9, 4, 6], [5, 5, 9]],
  [[10, 3, 4], [3, 4, 7], [6, 5, 8]],
];

// `fundo`: y da última linha dos cristais (12 no bloco do mapa; sobe no ícone, que tem pedra embaixo).
export function aglomerado(t, variante, fundo = 12) {
  for (const [x, larg, alt] of AGLOMERADOS[variante]) cristal(t, x, fundo, larg, alt);
}

// Contorno em azul-marinho em volta dos cristais (as cores deles não são bases de rampa, então o
// `sombrear` só desenha o contorno, sem mexer nos tons).
export function contornar(t) {
  return sombrear(t, { contorno: true, tintaContorno: CONTORNO_MINERIO });
}

// Luz em volta: 1 pixel bem perto e, a 2 pixels, só em xadrez (pontilhado, sem degradê mole).
export function halo(t) {
  const origem = t.copia();
  for (let y = 0; y < t.h; y++) for (let x = 0; x < t.w; x++) {
    if (origem.cheio(x, y)) continue;
    let perto = 9;
    for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) if (origem.cheio(x + dx, y + dy)) perto = Math.min(perto, Math.max(Math.abs(dx), Math.abs(dy)));
    if (perto === 1) t.p(x, y, `rgba(${HALO},0.24)`);
    else if (perto === 2 && (x + y) % 2 === 0) t.p(x, y, `rgba(${HALO},0.1)`);
  }
  return t;
}

// Faísca de quatro pontas: miolo branco e braços ciano.
export function faisca(t, cx, cy, grande = false) {
  t.p(cx, cy, '#ffffff');
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) t.p(cx + dx, cy + dy, tom('minerio', 1));
  if (grande) for (const [dx, dy] of [[2, 0], [-2, 0], [0, 2], [0, -2]]) t.p(cx + dx, cy + dy, 'rgba(230,253,255,0.7)');
}
