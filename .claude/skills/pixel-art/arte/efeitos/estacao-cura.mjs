// =====================================================================
//  ESTAÇÃO DE CURA (be61): o balcão médico da casa e a área que ele cura.
//    efeitos/estacao-cura (24 x 24, âncora no centro; o balcão passa um pouco do tile de 16 x 16)
//      estacao-quebrada  -> o balcão rachado, sem o pano aceso e com os frascos caídos
//      estacao-cura-0..3 -> tampo vermelho, pano com a cruz e três poções (um brilho passa de frasco em frasco)
//    efeitos/area-cura (80 x 80 = o cômodo de 5 x 5 células, âncora no canto de cima à esquerda)
//      area-cura-0..3    -> contorno verde arredondado no chão, com cruzinhas pulsando (é luz: sem contorno)
//  Os quatro cantos da área ficam vazios: é onde moram as construções (loja, armazém, escada e o balcão).
// =====================================================================
import { sprite, Tela, base, tom, TINTA } from '../../kit/pixel.mjs';

const S = 24, N = 4;
const V = (i) => tom('verde', i);
const rgba = (hexCor, a) => {
  const n = parseInt(hexCor.slice(1), 16);
  return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`;
};

// ---- o balcão: corpo de madeira em x 4..19, tampo em y 10..13
function movel(t) {
  t.r(4, 13, 16, 8, base('madeira'));                                     // corpo
  t.r(3, 10, 18, 4, base('vermelho'));                                    // tampo
}
function detalhesDoMovel(t) {
  t.r(4, 10, 16, 1, tom('vermelho', 0)); t.r(3, 13, 18, 1, tom('vermelho', 2));
  t.r(6, 16, 12, 1, tom('madeira', 2)); t.r(6, 19, 12, 1, tom('madeira', 2));   // tábuas
  for (const x of [4, 18]) { t.r(x, 14, 2, 7, tom('madeira', 0)); t.p(x, 15, TINTA); t.p(x + 1, 19, TINTA); }   // pés
}
// o pano claro que cai do tampo, com a cruz vermelha
function pano(t, claro, sombra, cruzCor) {
  t.r(8, 13, 8, 7, claro); t.r(9, 20, 6, 1, claro);
  t.r(8, 19, 8, 1, sombra); t.r(9, 20, 6, 1, sombra);
  t.r(11, 14, 2, 5, cruzCor); t.r(9, 15, 6, 2, cruzCor);
}
// frasco de poção: gargalo, rolha e o líquido verde (x = canto esquerdo do bojo de 4 px)
function pocao(t, x, brilha) {
  t.r(x + 1, 3, 2, 1, tom('madeira', 1));                                 // rolha
  t.r(x + 1, 4, 2, 2, tom('tecidoBranco', 1));                            // gargalo
  t.r(x, 6, 4, 4, tom('tecidoBranco', 1));                                // vidro
  t.r(x, 7, 4, 3, V(1)); t.r(x, 7, 4, 1, V(0)); t.r(x, 9, 4, 1, V(2));    // líquido
  t.p(x, 7, '#ffffff');
  if (brilha) { t.p(x + 1, 4, '#ffffff'); t.p(x + 1, 6, '#ffffff'); t.p(x + 2, 2, V(0)); }
}

function pronta(q) {
  return sprite(S, S, movel, { depois: (t) => {
    detalhesDoMovel(t);
    pano(t, tom('osso', 0), tom('osso', 2), tom('vermelho', 1));
    // contorno escuro dos frascos antes deles, para não se grudarem
    for (const x of [3, 10, 17]) { t.r(x - 1, 5, 6, 5, TINTA); t.r(x, 2, 4, 3, TINTA); }
    [3, 10, 17].forEach((x, i) => pocao(t, x, q === i));
  } });
}

function quebrada() {
  return sprite(S, S, (t) => {
    movel(t);
    t.apagar(17, 10, 4, 2); t.apagar(19, 12, 2, 1);                       // um pedaço do tampo se foi
    t.r(1, 20, 3, 2, base('madeira')); t.r(20, 19, 3, 3, base('madeira'));  // lascas no chão
  }, { depois: (t) => {
    detalhesDoMovel(t);
    pano(t, tom('tecidoBranco', 2), tom('tecidoBranco', 3), tom('vermelho', 3));
    // rachaduras no corpo e no tampo
    for (const [a, b] of [[[6, 14], [7, 17]], [[7, 17], [6, 20]], [[17, 13], [16, 17]], [[16, 17], [17, 20]], [[13, 10], [14, 13]]]) t.linha(...a, ...b, TINTA);
    // um frasco vazio em pé e outro caído, derramado
    t.r(4, 6, 4, 4, tom('tecidoBranco', 2)); t.r(5, 4, 2, 2, tom('tecidoBranco', 2)); t.p(4, 6, '#ffffff'); t.p(6, 8, TINTA);
    t.r(12, 8, 4, 2, tom('tecidoBranco', 2)); t.r(16, 8, 2, 1, tom('tecidoBranco', 1)); t.r(9, 9, 3, 1, V(3));
  } });
}

// ---- a área no chão
const LADO = 80, CANTO = 16, RECUO = 3, RAIO = 14;

// Distância (negativa por dentro) até a borda do quadrado arredondado.
function borda(x, y) {
  const meio = LADO / 2, alcance = meio - RECUO - RAIO;
  const dx = Math.max(Math.abs(x + 0.5 - meio) - alcance, 0), dy = Math.max(Math.abs(y + 0.5 - meio) - alcance, 0);
  return Math.hypot(dx, dy) - RAIO;
}

function cruzinha(t, cx, cy, braco, cor) {
  t.r(cx - 1, cy - braco, 2, braco * 2, cor);
  t.r(cx - braco, cy - 1, braco * 2, 2, cor);
}

function area(q) {
  const t = new Tela(LADO, LADO), pulso = [0, 1, 2, 1][q];
  for (let y = 0; y < LADO; y++) {
    for (let x = 0; x < LADO; x++) {
      const d = borda(x, y);
      if (d >= 1) continue;
      if (d >= 0) t.p(x, y, rgba(V(2), 0.35 + pulso * 0.1));             // brilho de fora
      else if (d >= -1) t.p(x, y, rgba(V(1), 0.95));                      // o fio verde
      else if (d >= -3) t.p(x, y, rgba(V(1), 0.22 + pulso * 0.08));      // brilho de dentro
      else t.p(x, y, rgba(V(1), 0.07));                                   // o chão curado
    }
  }
  const forte = rgba(V(1), 0.55 + pulso * 0.15);
  cruzinha(t, 40, 40, 6, forte);
  for (const [x, y] of [[40, 10], [40, 70], [10, 40], [70, 40]]) cruzinha(t, x, y, 3, forte);
  // os cantos ficam para as construções
  for (const x of [0, LADO - CANTO]) for (const y of [0, LADO - CANTO]) t.apagar(x, y, CANTO, CANTO);
  return t;
}

export default function () {
  const balcao = { 'estacao-quebrada': quebrada() }, ligadas = [], areas = {}, pulsando = [];
  for (let q = 0; q < N; q++) {
    balcao[`estacao-cura-${q}`] = pronta(q);
    ligadas.push(`estacao-cura-${q}`);
    areas[`area-cura-${q}`] = area(q);
    pulsando.push(`area-cura-${q}`);
  }
  return [
    { nome: 'efeitos/estacao-cura', quadros: balcao, animacoes: { 'estacao-cura': ligadas }, ancora: { x: 0.5, y: 0.5 }, colunas: 5, zoomPrevia: 8, fps: 6 },
    { nome: 'efeitos/area-cura', quadros: areas, animacoes: { 'area-cura': pulsando }, ancora: { x: 0, y: 0 }, colunas: 4, zoomPrevia: 4, fps: 6 },
  ];
}
