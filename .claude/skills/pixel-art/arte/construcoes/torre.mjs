// =====================================================================
//  TORRE DE VIGIA (uma folha por time).
//    torre / torre-rachada : a torre ALTA, 16 x 32 (dois blocos de altura, âncora nos pés). Do chão para cima:
//                            base de pedra, corpo de toras com X de reforço e fresta de flecha, convés largo com
//                            guarda-corpo (onde o jogador fica) e uma bandeira do time tremulando no alto.
//    escada-cima / -baixo / -esquerda / -direita : o pé da escada, 16 x 16, no bloco de entrada. O nome diz para
//                            que lado está a torre; a seta do time e os degraus apontam para lá.
//  A ideia é bater o olho e saber: torre alta e larga em cima, escada de madeira encostada na base.
// =====================================================================
import { Tela, PALETA, base, tom, misturar } from '../../kit/pixel.mjs';

const TINTA = '#1c1326';

export function recorte(t, x, y, w, h) {
  const r = new Tela(w, h);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const v = t.ler(x + i, y + j); if (v[3]) r.p(i, j, v); }
  return r;
}

// gira a tela 90 graus no sentido horário
function girar(t) {
  const r = new Tela(t.h, t.w);
  for (let y = 0; y < t.h; y++) for (let x = 0; x < t.w; x++) { const v = t.ler(x, y); if (v[3]) r.p(t.h - 1 - y, x, v); }
  return r;
}

// contorno de 1 px na cor de tinta em volta de tudo o que foi pintado
function contornar(t) {
  const c = t.copia();
  for (let y = 0; y < t.h; y++) for (let x = 0; x < t.w; x++) {
    if (c.cheio(x, y)) continue;
    if ([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => c.cheio(x + dx, y + dy))) t.p(x, y, TINTA);
  }
  return t;
}

const RACHA = (t, pts) => pts.forEach(([x, y]) => t.p(x, y, '#140e1c'));

// ---------------------------------------------------------------------
//  a torre alta: 16 x 32
// ---------------------------------------------------------------------
function torre(time, rachado) {
  const t = new Tela(16, 32), T = PALETA[time], m = PALETA.madeira, c = PALETA.couro, p = PALETA.pedra, o = PALETA.ouro;

  // base de pedra (y 27..31): três fiadas de blocos, um pouco mais larga que o corpo
  t.r(1, 27, 14, 5, p[1]);
  for (let fila = 0; fila < 3; fila++) {
    const y = 27 + fila * 2;
    t.r(1, y, 14, 1, p[0]);
    if (fila < 2) t.r(1, y + 1, 14, 1, p[2]);
    for (let x = (fila % 2 ? 4 : 8); x < 15; x += 7) t.r(x, y, 1, 2, p[3]);
  }
  t.r(1, 31, 14, 1, p[3]); t.r(1, 27, 1, 5, p[0]); t.r(14, 27, 1, 5, p[2]);

  // corpo de toras empilhadas (y 14..26): cada tora tem 3 px de altura, com as pontas redondas nos cantos
  t.r(3, 14, 10, 13, m[1]);
  for (let y = 14; y < 27; y += 3) {
    t.r(3, y, 10, 1, m[0]);                                   // luz no alto da tora
    t.r(3, y + 2, 10, 1, m[2]);                               // sombra embaixo
    t.r(3, y, 1, 3, c[0]); t.r(12, y, 1, 3, c[2]);            // pontas das toras nos cantos
    t.p(2 + (y % 2), y + 1, m[0]);                            // a ponta que sobra
  }
  t.r(3, 14, 10, 1, c[2]);
  t.r(7, 18, 2, 4, '#140e1c'); t.r(7, 18, 2, 1, o[2]); t.r(6, 18, 1, 4, c[1]); t.r(9, 18, 1, 4, c[1]);   // fresta de flecha com moldura

  // faixa do time pendurada do convés, para a torre mostrar de quem é
  t.r(10, 15, 3, 8, T[1]); t.r(10, 15, 3, 1, T[0]); t.r(12, 16, 1, 7, T[2]);
  t.poli([[10, 23], [13, 23], [11.5, 25.5]], T[1]); t.p(11, 23, T[2]);

  // escoras em diagonal sob o convés (mísulas)
  t.poli([[1, 13], [4, 13], [4, 16]], c[2]); t.poli([[12, 13], [15, 13], [12, 16]], c[2]);
  t.linha(1, 13, 4, 16, c[3]); t.linha(14, 13, 11, 16, c[3]);

  // convés largo (y 7..13): piso de tábuas visto de cima e a borda da frente, grossa
  t.r(0, 7, 16, 5, m[0]);
  for (let x = 3; x < 16; x += 4) t.r(x, 7, 1, 5, m[1]);
  t.r(0, 7, 16, 1, o[0]);
  t.r(0, 12, 16, 2, c[1]); t.r(0, 12, 16, 1, c[0]); t.r(0, 13, 16, 1, c[3]);

  // guarda-corpo: corrimão de trás e postes dos cantos com tampa dourada
  t.r(1, 5, 14, 2, c[1]); t.r(1, 5, 14, 1, c[0]); t.r(1, 6, 14, 1, c[3]);
  for (const x of [0, 14]) { t.r(x, 4, 2, 9, c[1]); t.r(x, 4, 2, 1, o[0]); t.r(x ? x + 1 : x, 5, 1, 8, c[3]); }
  t.r(2, 10, 3, 1, c[1]); t.r(11, 10, 3, 1, c[1]);                       // corrimão da frente, com vão no meio

  // bandeira do time no poste da direita, tremulando
  t.r(14, 0, 1, 5, c[1]);
  t.r(8, 0, 6, 1, T[0]);
  t.r(8, 1, 6, 2, T[1]); t.r(9, 3, 5, 1, T[2]); t.r(10, 4, 3, 1, T[3]);
  t.p(15, 0, o[0]);

  contornar(t);
  if (rachado) RACHA(t, [[6, 15], [7, 16], [7, 19], [8, 20], [8, 23], [9, 27], [8, 29], [9, 30], [4, 8], [5, 9], [5, 10]]);
  return t;
}

// ---------------------------------------------------------------------
//  o pé da escada (para o lado "cima" = torre no bloco de cima; as outras são giradas)
// ---------------------------------------------------------------------
function escadaCima(time) {
  const t = new Tela(16, 16), T = PALETA[time], m = PALETA.madeira, c = PALETA.couro, o = PALETA.ouro;
  // pátio de tábuas escuras, para a escada clara se destacar
  t.r(1, 1, 14, 14, c[2]);
  for (let y = 1; y < 15; y += 4) { t.r(1, y, 14, 1, c[1]); t.r(1, y + 3, 14, 1, c[3]); }
  // escada: dois trilhos claros e compridos e degraus de ponta a ponta
  for (const x of [3, 11]) { t.r(x, 0, 2, 16, m[0]); t.r(x + 1, 0, 1, 16, m[1]); }
  for (let y = 2; y < 16; y += 3) { t.r(5, y, 6, 2, m[0]); t.r(5, y + 2, 6, 1, c[3]); }
  // seta grande do time, com borda clara, apontando para a torre
  t.poli([[8, 1.5], [12.5, 8], [3.5, 8]], '#ffffff');
  t.poli([[8, 3], [11, 7.5], [5, 7.5]], T[1]);
  t.r(7, 8, 2, 3, T[1]);
  // pinos dourados na ponta que encosta na torre
  t.p(3, 0, o[0]); t.p(12, 0, o[0]);
  return contornar(t);
}

export default function () {
  return ['vermelho', 'azul'].map((time) => {
    const cima = escadaCima(time);
    const direita = girar(cima), baixo = girar(direita), esquerda = girar(baixo);
    return {
      nome: `construcoes/torre-${time}`,
      quadros: { torre: torre(time, false), 'torre-rachada': torre(time, true), 'escada-cima': cima, 'escada-direita': direita, 'escada-baixo': baixo, 'escada-esquerda': esquerda },
      ancora: { x: 0, y: 1 },
      colunas: 3,
      zoomPrevia: 8,
    };
  });
}
void base; void tom; void misturar;
