// =====================================================================
//  TIROS: o clarão na boca do cano de cada arma e a faísca onde o tiro bate. É luz: sem contorno.
//
//  Clarões, desenhados com o cano apontando para a DIREITA e a âncora na boca do cano (esquerda, meio);
//  o jogo gira para a mira. 2 quadros cada: o estouro e o resto apagando.
//    clarao-pistola-0..1   16 x 16   estrela curta de três pontas
//    clarao-shotgun-0..1   28 x 28   leque largo (são 5 chumbos) com fumaça no segundo quadro
//    clarao-sniper-0..1    36 x 16   lança comprida e fina com uma cruz na boca do cano
//
//  Impactos (folha separada, efeitos/impactos), 16 x 16, âncora no centro, 4 quadros (estalo, raios e estilhaços, estilhaços longe, resto):
//    impacto-bala-0..3     fogo (bala de pistola, shotgun, sniper e torreta)
//    impacto-magia-0..3    ciano (tiro das armas criadas pela IA)
//    impacto-flecha-0..3   branco e madeira (flecha batendo)
// =====================================================================
import { Tela, tom, BAYER4 } from '../../kit/pixel.mjs';

const BRANCO = '#ffffff';
const F = (i) => tom('fogo', i);
const FUMACA = tom('tecidoBranco', 2);
const bayer = (x, y) => BAYER4[y & 3][x & 3];

// Clarão em leque a partir da boca do cano (1, h/2). `comprimento` em px, `abertura` em graus para
// cada lado, `pontas`: quantas pontas o leque tem. Quadro 1: menor, mais frio e pontilhado.
function clarao(w, h, { comprimento, abertura, pontas }, q) {
  const t = new Tela(w, h);
  const ox = 1, oy = h / 2;
  const tamanho = q ? 0.72 : 1;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const dx = x + 0.5 - ox, dy = y + 0.5 - oy;
    if (dx < 0) continue;
    const r = Math.hypot(dx, dy);
    const ang = (Math.atan2(dy, dx) * 180) / Math.PI;
    if (Math.abs(ang) > abertura) continue;
    const forma = Math.cos(((ang / abertura) * Math.PI) / 2) ** 0.3;                 // fecha nas bordas do leque
    const ponta = 0.72 + 0.28 * Math.cos((ang / abertura) * Math.PI * (pontas - 1));   // pontas alternadas
    const limite = comprimento * tamanho * forma * ponta;
    if (r > limite) continue;
    const k = r / limite;
    if (!q) t.p(x, y, k < 0.35 ? BRANCO : k < 0.7 ? F(0) : F(1));
    else if (k < 0.45) t.p(x, y, F(1));
    else if (bayer(x, y) < 10) t.p(x, y, F(2));
  }
  return t;
}

const PISTOLA = { comprimento: 11, abertura: 52, pontas: 3 };
const SHOTGUN = { comprimento: 22, abertura: 44, pontas: 5 };
const SNIPER = { comprimento: 32, abertura: 9, pontas: 1 };

function claraoPistola(q) {
  const t = clarao(16, 16, PISTOLA, q);
  if (!q) { t.p(13, 3, F(1)); t.p(14, 12, F(1)); } else { t.p(14, 2, F(2)); t.p(15, 13, F(2)); }
  return t;
}
function claraoShotgun(q) {
  const t = clarao(28, 28, SHOTGUN, q);
  if (!q) for (const [x, y] of [[24, 5], [26, 14], [24, 22], [20, 2], [20, 25]]) t.p(x, y, F(1));
  else for (const [cx, cy] of [[18, 8], [21, 14], [18, 20]]) {                       // três bolotas de fumaça
    for (let y = cy - 2; y <= cy + 2; y++) for (let x = cx - 2; x <= cx + 2; x++) if (Math.hypot(x - cx, y - cy) <= 2.3 && bayer(x, y) < 9) t.p(x, y, FUMACA);
  }
  return t;
}
function claraoSniper(q) {
  const t = clarao(36, 16, SNIPER, q);
  if (!q) { t.r(2, 2, 1, 12, F(0)); t.r(1, 5, 3, 6, BRANCO); t.r(4, 7, 26, 2, BRANCO); }    // cruz na boca e miolo da lança
  else { t.r(2, 5, 1, 6, F(1)); t.r(4, 7, 14, 2, F(1)); }
  return t;
}

// Faísca do impacto, na rampa `r` (4 tons). Estilhaços voam para fora a cada quadro.
const ESTILHACOS = [[-1, -0.6], [1, -0.5], [-0.7, 0.8], [0.8, 0.7], [0.1, -1], [-0.2, 1], [-1, 0.1], [1, 0.15]];
function impacto(r, q) {
  const t = new Tela(16, 16);
  const c = 8;
  if (q === 0) {
    t.r(c - 2, c - 2, 4, 4, BRANCO);
    t.r(c - 3, c - 1, 6, 2, tom(r, 0)); t.r(c - 1, c - 3, 2, 6, tom(r, 0));
    t.r(c - 1, c - 1, 2, 2, BRANCO);
  } else if (q === 1) {
    t.r(c - 5, c - 1, 10, 2, tom(r, 1)); t.r(c - 1, c - 5, 2, 10, tom(r, 1));
    t.r(c - 2, c - 1, 4, 2, tom(r, 0)); t.r(c - 1, c - 2, 2, 4, tom(r, 0));
    for (const [dx, dy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { t.p(c - 0.5 + dx * 2.5, c - 0.5 + dy * 2.5, tom(r, 1)); t.p(c - 0.5 + dx * 3.5, c - 0.5 + dy * 3.5, tom(r, 2)); }
  }
  if (q >= 1) {
    const longe = [0, 4.5, 6, 7][q];
    ESTILHACOS.forEach(([dx, dy], i) => {
      if (q === 3 && i % 2) return;
      t.p(c - 0.5 + dx * longe, c - 0.5 + dy * longe + (q - 1), tom(r, q === 1 ? 0 : q === 2 ? 1 : 2));   // caem um pouco
    });
  }
  if (q === 2) for (let y = c - 2; y <= c + 1; y++) for (let x = c - 2; x <= c + 1; x++) if (bayer(x, y) < 6) t.p(x, y, tom(r, 2));
  return t;
}

export default function () {
  const n = (nome, total) => Array.from({ length: total }, (_, q) => `${nome}-${q}`);
  // Folha dos clarões (uma arma por linha).
  const claroes = {};
  for (let q = 0; q < 2; q++) claroes[`clarao-pistola-${q}`] = claraoPistola(q);
  for (let q = 0; q < 2; q++) claroes[`clarao-shotgun-${q}`] = claraoShotgun(q);
  for (let q = 0; q < 2; q++) claroes[`clarao-sniper-${q}`] = claraoSniper(q);
  const ancoras = {};
  for (const nome of Object.keys(claroes)) ancoras[nome] = { x: 0, y: 0.5 };
  const animacoesClarao = { 'clarao-pistola': n('clarao-pistola', 2), 'clarao-shotgun': n('clarao-shotgun', 2), 'clarao-sniper': n('clarao-sniper', 2) };
  // Folha dos impactos: uma linha por tipo, 4 quadros lado a lado (o jogo anima andando pela linha).
  const RAMPAS = { bala: 'fogo', magia: 'magia', flecha: 'tecidoBranco' };
  const impactos = {};
  const animacoesImpacto = {};
  for (const [nome, rampa] of Object.entries(RAMPAS)) {
    for (let q = 0; q < 4; q++) impactos[`impacto-${nome}-${q}`] = impacto(rampa, q);
    animacoesImpacto[`impacto-${nome}`] = n(`impacto-${nome}`, 4);
  }
  return [
    { nome: 'efeitos/tiros', quadros: claroes, animacoes: animacoesClarao, ancora: { x: 0, y: 0.5 }, ancoras, colunas: 2, zoomPrevia: 8, fps: 12 },
    { nome: 'efeitos/impactos', quadros: impactos, animacoes: animacoesImpacto, ancora: { x: 0.5, y: 0.5 }, colunas: 4, zoomPrevia: 8, fps: 12 },
  ];
}
