// =====================================================================
//  MACHADO: os rastros dos dois ataques, em pixel art (é luz e vento: sem contorno, tons pintados à mão).
//
//  giro-0..7      80 x 80, âncora no centro. O redemoinho do giro (botão direito): uma lâmina de vento grossa
//                 atrás da cabeça do machado, que afina e vira pontilhado na cauda, um arco menor do lado
//                 oposto (o ar sendo puxado), o anel pontilhado do alcance (2 blocos = 32 px) e poeira
//                 jogada pra fora. O quadro q é o machado apontando para q × 45° (0 = direita, horário):
//                 o jogo escolhe o quadro pelo ângulo do giro, sem girar o desenho.
//  golpe-0..3     48 x 56, âncora na mão (16, 28). O corte do golpe normal, desenhado mirando para a
//                 direita (o jogo gira para a mira): nasce fino no alto, abre numa meia-lua larga, e some
//                 em pontilhado soltando faíscas na ponta de baixo.
//  poeira-0..3    32 x 20, âncora no meio da base. A pancada no chão no fim do golpe: poeira que abre e some.
//
//  Cores: branco e lilás claro da rampa `tecidoBranco` (aço cortando o ar, combina com a caverna roxa) e
//  faíscas da rampa `fogo`. O dash da espada é ciano (`magia`): os dois não se confundem.
// =====================================================================
import { Tela, tom, BAYER4, sorte } from '../../kit/pixel.mjs';

const BRANCO = '#ffffff';
const A = (i) => tom('tecidoBranco', i);          // 0 branco · 1 lilás claro · 2 lilás · 3 lilás escuro
const F = (i) => tom('fogo', i);
const PO = (i) => tom('pedra', i);

const graus = (rad) => ((rad * 180) / Math.PI + 720) % 360;
const bayer = (x, y) => BAYER4[y & 3][x & 3];     // 0 a 15

// Tom do rastro pela força (1 = recém-cortado, 0 = sumindo). Abaixo de 0,3 vira pontilhado.
function pintarRastro(t, x, y, forca) {
  if (forca > 0.78) t.p(x, y, BRANCO);
  else if (forca > 0.56) t.p(x, y, A(1));
  else if (forca > 0.36) t.p(x, y, A(2));
  else if (forca > 0.2) { if (bayer(x, y) < 11) t.p(x, y, A(2)); }
  else if (forca > 0.08) { if (bayer(x, y) < 6) t.p(x, y, A(3)); }
}

// ---------------------------------------------------------------------
//  GIRO
// ---------------------------------------------------------------------
const G = 80, C = 40, ALCANCE = 32;

function giro(q) {
  const t = new Tela(G, G);
  const cabeca = q * 45;                           // para onde o machado aponta neste quadro
  for (let y = 0; y < G; y++) for (let x = 0; x < G; x++) {
    const dx = x + 0.5 - C, dy = y + 0.5 - C;
    const r = Math.hypot(dx, dy);
    const ang = graus(Math.atan2(dy, dx));
    const atras = (cabeca - ang + 720) % 360;      // quantos graus atrás da cabeça do machado

    // anel do alcance: pontilhado, andando junto com o giro
    if (r >= ALCANCE - 0.5 && r < ALCANCE + 0.5 && Math.floor((ang + cabeca) / 7.5) % 2 === 0) t.p(x, y, PO(1));

    // lâmina de vento principal: 235° de cauda, espiralando um pouco pra dentro
    if (atras <= 235) {
      const k = atras / 235;
      const fora = 30.5 - 3 * k;
      const grossura = 1.2 + 8 * (1 - k) ** 1.4;
      if (r <= fora && r >= fora - grossura) {
        const v = (fora - r) / grossura;           // 0 na borda de fora, 1 na de dentro
        pintarRastro(t, x, y, (1 - k) * (1 - 0.55 * v) + (v < 0.22 ? 0.12 : 0));
      }
    }
    // arco menor do lado oposto: o ar sendo puxado pro centro
    const atras2 = (cabeca + 180 - ang + 720) % 360;
    if (atras2 <= 120) {
      const k = atras2 / 120;
      const fora = 18.5 - 2 * k;
      if (r <= fora && r >= fora - (2.4 - 1.4 * k)) pintarRastro(t, x, y, 0.62 * (1 - k));
    }
  }
  // brilho na cabeça do machado e duas faíscas saindo à frente
  const rad = (cabeca * Math.PI) / 180;
  const px = (raio, desvio = 0) => [Math.floor(C + Math.cos(rad + desvio) * raio), Math.floor(C + Math.sin(rad + desvio) * raio)];
  const [bx, by] = px(29);
  t.r(bx - 1, by, 3, 1, BRANCO); t.r(bx, by - 1, 1, 3, BRANCO);
  t.p(...px(33, 0.16), F(0)); t.p(...px(35, 0.3), F(1));
  // poeira jogada pra fora, logo atrás da lâmina (sempre nos mesmos lugares em relação ao machado)
  const acaso = sorte(7);
  for (let i = 0; i < 5; i++) {
    const [x, y] = px(34 + acaso() * 4, -(0.35 + i * 0.3 + acaso() * 0.1));
    t.p(x, y, i < 2 ? PO(0) : PO(1));
    if (i === 1) t.p(x + 1, y, PO(0));
  }
  return t;
}

// ---------------------------------------------------------------------
//  GOLPE (mirando para a direita; a mão fica em MAO)
// ---------------------------------------------------------------------
const GW = 48, GH = 56, MAO = { x: 16, y: 28 }, RAIO = 23;
// Cada quadro: de que ângulo a que ângulo vai o corte, a grossura no meio e a força (brilho).
const GOLPE = [
  { de: -108, ate: -40, grossura: 4.5, forca: 1 },
  { de: -108, ate: 62, grossura: 12, forca: 1 },
  { de: -62, ate: 66, grossura: 8.5, forca: 0.5 },
  { de: -12, ate: 68, grossura: 4.5, forca: 0.24 },
];

function golpe(q) {
  const t = new Tela(GW, GH);
  const { de, ate, grossura, forca } = GOLPE[q];
  for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) {
    const dx = x + 0.5 - MAO.x, dy = y + 0.5 - MAO.y;
    const r = Math.hypot(dx, dy);
    const ang = (Math.atan2(dy, dx) * 180) / Math.PI;
    if (ang < de || ang > ate) continue;
    const s = (ang - de) / (ate - de);             // 0 no começo do corte, 1 na ponta (onde o machado está)
    // meia-lua: fina no começo, mais larga perto da ponta
    const larg = grossura * Math.sin(Math.PI * Math.min(1, s * 0.92 + 0.06)) ** 0.75 * (0.45 + 0.55 * s);
    if (r > RAIO || r < RAIO - larg) continue;
    const v = (RAIO - r) / Math.max(1, larg);
    pintarRastro(t, x, y, forca * (0.5 + 0.5 * s) * (1 - 0.5 * v) + (v < 0.25 ? 0.14 * forca + 0.06 : 0));
  }
  // ponta do corte: brilho e faíscas que se soltam e apagam
  const ponta = (ang, raio) => [Math.floor(MAO.x + Math.cos((ang * Math.PI) / 180) * raio), Math.floor(MAO.y + Math.sin((ang * Math.PI) / 180) * raio)];
  if (q === 1) {
    const [x, y] = ponta(60, RAIO - 2);
    t.r(x - 2, y, 5, 1, BRANCO); t.r(x, y - 2, 1, 5, BRANCO);
    t.p(...ponta(70, RAIO + 1), F(0)); t.p(...ponta(76, RAIO - 3), F(1));
  }
  if (q === 2) {
    const [x, y] = ponta(64, RAIO - 2);
    t.r(x - 1, y, 3, 1, A(1)); t.r(x, y - 1, 1, 3, A(1)); t.p(x, y, BRANCO);
    t.p(...ponta(74, RAIO + 3), F(1)); t.p(...ponta(82, RAIO - 2), F(1)); t.p(...ponta(58, RAIO + 3), F(0));
  }
  if (q === 3) {
    t.p(...ponta(78, RAIO + 5), F(2)); t.p(...ponta(88, RAIO - 1), F(2)); t.p(...ponta(56, RAIO + 5), F(1));
  }
  return t;
}

// ---------------------------------------------------------------------
//  POEIRA da pancada no chão
// ---------------------------------------------------------------------
const PW = 32, PH = 20;
// Bolotas de poeira: x do centro, quanto sobem, raio máximo, lado pra onde abrem.
const BOLOTAS = [
  { x: 16, sobe: 6, raio: 5, lado: 0 },
  { x: 11, sobe: 3, raio: 4.2, lado: -1 },
  { x: 21, sobe: 3, raio: 4.2, lado: 1 },
  { x: 7, sobe: 1, raio: 3, lado: -1 },
  { x: 25, sobe: 1, raio: 3, lado: 1 },
];

function poeira(q) {
  const t = new Tela(PW, PH);
  const abre = [0.45, 0.8, 1, 1.1][q];
  for (const b of BOLOTAS) {
    const cx = b.x + b.lado * q * 1.6, cy = PH - 3 - b.sobe * abre, raio = b.raio * abre;
    for (let y = 0; y < PH; y++) for (let x = 0; x < PW; x++) {
      const d = Math.hypot(x + 0.5 - cx, (y + 0.5 - cy) * 1.25);
      if (d > raio) continue;
      const claro = y + 0.5 < cy - raio * 0.2;      // luz de cima
      if (q <= 1) t.p(x, y, claro ? A(1) : A(2));
      else if (q === 2) { if (bayer(x, y) < 11) t.p(x, y, claro ? A(1) : A(2)); }
      else if (bayer(x, y) < 5) t.p(x, y, A(2));
    }
  }
  if (q === 0) { t.r(14, PH - 3, 5, 1, BRANCO); t.r(16, PH - 5, 1, 4, BRANCO); }   // estalo do impacto
  if (q <= 1) for (const [x, y] of [[5, PH - 7], [27, PH - 8], [12, PH - 12 - q * 2], [20, PH - 13 - q * 2]]) t.p(x, y, PO(0));  // lascas
  return t;
}

export default function () {
  const quadros = {};
  for (let q = 0; q < 8; q++) quadros[`giro-${q}`] = giro(q);
  for (let q = 0; q < 4; q++) quadros[`golpe-${q}`] = golpe(q);
  for (let q = 0; q < 4; q++) quadros[`poeira-${q}`] = poeira(q);
  const nomes = (prefixo, n) => Array.from({ length: n }, (_, q) => `${prefixo}-${q}`);
  const ancoras = {};
  for (const nome of nomes('golpe', 4)) ancoras[nome] = { x: MAO.x / GW, y: MAO.y / GH };
  for (const nome of nomes('poeira', 4)) ancoras[nome] = { x: 0.5, y: 1 };
  const animacoes = { giro: nomes('giro', 8), golpe: nomes('golpe', 4), poeira: nomes('poeira', 4) };
  return [{ nome: 'efeitos/machado', quadros, animacoes, ancora: { x: 0.5, y: 0.5 }, ancoras, colunas: 4, zoomPrevia: 5, fps: 12 }];
}
