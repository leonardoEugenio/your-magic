// =====================================================================
//  POSES DE VITÓRIA E DERROTA do aventureiro (telas do fim da partida). Uma folha por time.
//  Quadros de 24 x 30 (o boneco de 16 x 24 no meio, com folga em volta para os braços e o pulo).
//  Cada pose tem 2 quadros (respira, pula, acena...), a 4 por segundo.
//    vitoria-0..9-<f> : bracos-pra-cima, punho-erguido, pulo, joinha, musculo, aceno, danca, continencia, confiante, paz
//    derrota-0..9-<f> : cabeca-baixa, ajoelhado, sentado, mao-na-testa, chorando, maos-na-cabeca, ombros-caidos,
//                       abracando-joelhos, chutando-pedra, emburrado
//  Mesmo corpo, rosto e cores do aventureiro: muda o braço (ombro → mão), as pernas, a altura do corpo e o rosto.
// =====================================================================
import { sprite, sombraChao, base, tom, TINTA } from '../../kit/pixel.mjs';
import { LOOK } from './aventureiro.mjs';

const W = 24, H = 30, OX = 4, OY = 5;           // o boneco base (16 x 24) começa em (OX, OY)
const OMBRO = { e: [2, 12], d: [12, 12] };      // ombros no quadro base (canto de cima do braço de 2 px)

// braço grosso de 2 px do ombro até a mão, manga na cor do time e a mão de 2 x 2
function braco(t, L, [sx, sy], [hx, hy], b) {
  t.linha(sx + OX, sy + b + OY, hx + OX, hy + OY, base(L.pele));
  t.linha(sx + 1 + OX, sy + b + OY, hx + 1 + OX, hy + OY, base(L.pele));
  t.r(sx + OX, sy + b + OY, 2, 1, tom(L.time, 2));
  t.r(hx + OX, hy + OY, 2, 2, base(L.pele));
}

// pernas: normal, aberta (pés afastados), pulo (encolhidas), ajoelhado, sentado (pés para os lados), chute
function pernas(t, L, modo, b) {
  const p = (x, y, w, h, c) => t.r(x + OX, y + OY, w, h, c);
  if (modo === 'pulo') { p(5, 18 + b, 2, 2, base(L.calca)); p(9, 18 + b, 2, 2, base(L.calca)); p(4, 20 + b, 3, 2, base(L.bota)); p(9, 20 + b, 3, 2, base(L.bota)); return; }
  if (modo === 'ajoelhado') { p(5, 18 + b, 2, 1, base(L.calca)); p(3, 19 + b, 4, 2, base(L.calca)); p(9, 18 + b, 2, 3, base(L.calca)); p(9, 20 + b, 3, 1, base(L.bota)); p(1, 20 + b, 3, 1, base(L.bota)); return; }
  if (modo === 'sentado') { p(3, 18 + b, 4, 2, base(L.calca)); p(9, 18 + b, 4, 2, base(L.calca)); p(1, 18 + b, 2, 2, base(L.bota)); p(13, 18 + b, 2, 2, base(L.bota)); return; }
  const [e, d] = modo === 'aberta' ? [3, 11] : [5, 9];
  p(e, 18, 2, 3, base(L.calca)); p(d, 18, 2, 3, base(L.calca));
  p(e - 1, 20, 3, 2, base(L.bota));
  if (modo === 'chute') { p(d + 2, 18, 3, 2, base(L.calca)); p(d + 4, 17, 2, 3, base(L.bota)); } else p(d, 20, 3, 2, base(L.bota));
}

// rosto: olhos (normal, feliz "^", piscando, fechado, triste, x) e boca (sorriso, aberta, reta, triste, o)
function rosto(t, L, olhos, boca, b, baixa) {
  const p = (x, y, c) => t.p(x + OX, y + b + OY + (baixa ? 1 : 0), c);
  const r = (x, y, w, h, c) => t.r(x + OX, y + b + OY + (baixa ? 1 : 0), w, h, c);
  const olho = (x, tipo) => {
    if (tipo === 'feliz') { p(x - 1, 9, TINTA); p(x, 8, TINTA); p(x + 1, 9, TINTA); return; }
    if (tipo === 'fechado') { r(x - 1, 9, 2, 1, TINTA); return; }
    if (tipo === 'triste') { r(x, 9, 1, 1, TINTA); p(x - 1, 8, TINTA); return; }
    if (tipo === 'x') { p(x - 1, 8, TINTA); p(x + 1, 10, TINTA); p(x, 9, TINTA); p(x + 1, 8, TINTA); p(x - 1, 10, TINTA); return; }
    r(x, 8, 1, 2, TINTA); p(x, 8, '#3a2c50');
  };
  const [oe, od] = olhos === 'piscando' ? ['normal', 'fechado'] : [olhos, olhos];
  olho(5, oe); olho(10, od);
  if (olhos !== 'triste' && olhos !== 'x') { p(4, 10, tom('rosa', 0)); p(11, 10, tom('rosa', 0)); }
  if (boca === 'sorriso') { r(6, 10, 4, 1, TINTA); p(6, 9.9, TINTA); }
  else if (boca === 'aberta') { r(6, 10, 4, 1, TINTA); r(7, 11, 2, 1, '#c8425a'); }
  else if (boca === 'triste') { r(7, 10, 2, 1, TINTA); p(6, 11, TINTA); p(9, 11, TINTA); }
  else if (boca === 'o') r(7, 10, 2, 2, TINTA);
  else r(7, 10, 2, 1, tom(L.pele, 2));
}

// o boneco de frente numa pose: `b` sobe (-) ou desce (+) tronco e cabeça; `baixa` inclina a cabeça
function pose(L, { bracos, pernas: modo = 'normal', b = 0, olhos = 'normal', boca = 'sorriso', baixa = false, extra }) {
  return sprite(W, H, (t) => {
    const r = (x, y, w, h, c) => t.r(x + OX, y + b + OY, w, h, c);
    pernas(t, L, modo, b);
    const atras = bracos.filter((a) => a.atras), frente = bracos.filter((a) => !a.atras);
    for (const a of atras) braco(t, L, a.ombro, a.mao, b);
    r(4, 12, 8, 6, base(L.time)); r(3, 17, 10, 1, base(L.time));                  // túnica
    r(4, 15, 8, 1, base(L.cinto)); r(7, 15, 2, 1, tom('ouro', 1));
    r(7, 12, 2, 1, tom(L.pele, 2));
    const h = baixa ? 1 : 0;                                                       // cabeça baixa: desce 1 px
    t.e(8 + OX, 6.5 + b + h + OY, 6.5, 5.6, base(L.cabelo));
    r(3, 7 + h, 10, 4, base(L.pele)); r(4, 11 + h, 8, 1, base(L.pele));
    r(3, 6 + h, 10, 1, base(L.cabelo)); r(4, 7 + h, 1, 1, base(L.cabelo)); r(11, 7 + h, 1, 1, base(L.cabelo));
    r(2, 4 + h, 12, 2, base(L.time));                                              // bandana
    r(5, 1 + h, 3, 1, tom(L.cabelo, 0)); r(4, 2 + h, 2, 1, tom(L.cabelo, 0));
    for (const a of frente) braco(t, L, a.ombro, a.mao, b);
  }, { luz: 'cima', depois: (t) => {
    rosto(t, L, olhos, boca, b, baixa);
    if (extra) extra(t, b);
    if (modo !== 'pulo') sombraChao(t, 8 + OX, 22.4 + OY, 5.5, 1.8);
    else sombraChao(t, 8 + OX, 22.4 + OY, 4, 1.4);
  } });
}

const E = (mao, atras) => ({ ombro: OMBRO.e, mao, atras });
const D = (mao, atras) => ({ ombro: OMBRO.d, mao, atras });
const P = (t, x, y, c) => t.p(x + OX, y + OY, c);
const brilho = (x, y) => (t) => { P(t, x, y, '#fff6c0'); P(t, x - 1, y, tom('ouro', 0)); P(t, x + 1, y, tom('ouro', 0)); P(t, x, y - 1, tom('ouro', 0)); P(t, x, y + 1, tom('ouro', 0)); };
const lagrimas = (f) => (t, b) => { P(t, 4, 10 + b + f, tom('agua', 1)); P(t, 11, 11 + b - f, tom('agua', 1)); P(t, 4, 12 + b + f, tom('agua', 0)); };
const nuvem = (f) => (t) => { for (const [x, y] of [[4, -4], [5, -5], [6, -5], [7, -5], [8, -4], [9, -5], [10, -4], [11, -4]]) P(t, x, y, tom('metal', 2)); for (let i = 0; i < 3; i++) P(t, 5 + i * 3, -2 + ((i + f) % 2), tom('agua', 1)); };
const gota = (t, b) => { P(t, 13, 4 + b, tom('agua', 0)); P(t, 13, 5 + b, tom('agua', 1)); };

// [nome, quadro 0, quadro 1]: cada pose em 2 quadros
const VITORIA = [
  ['bracos-pra-cima', { bracos: [E([0, 2]), D([14, 2])], boca: 'aberta', olhos: 'feliz' }, { bracos: [E([0, 1]), D([14, 1])], boca: 'aberta', olhos: 'feliz', b: -1 }],
  ['punho-erguido', { bracos: [E([3, 15]), D([13, 1])], olhos: 'feliz' }, { bracos: [E([3, 15]), D([13, 0])], olhos: 'feliz', b: -1, extra: brilho(14, -2) }],
  ['pulo', { bracos: [E([0, 3]), D([14, 3])], pernas: 'pulo', b: -4, boca: 'aberta', olhos: 'feliz' }, { bracos: [E([1, 6]), D([13, 6])], b: 0, boca: 'aberta', olhos: 'feliz' }],
  ['joinha', { bracos: [E([2, 16]), D([15, 10])], olhos: 'piscando', extra: (t) => P(t, 16, 9, base(LOOK.pele)) }, { bracos: [E([2, 16]), D([15, 9])], olhos: 'piscando', extra: (t) => { P(t, 16, 8, base(LOOK.pele)); brilho(18, 6)(t); } }],
  ['musculo', { bracos: [E([-1, 9]), D([15, 9])], pernas: 'aberta', boca: 'aberta' }, { bracos: [E([-1, 8]), D([15, 8])], pernas: 'aberta', boca: 'aberta', extra: brilho(-1, 5) }],
  ['aceno', { bracos: [E([2, 16]), D([15, 3])], olhos: 'feliz' }, { bracos: [E([2, 16]), D([12, 2])], olhos: 'feliz' }],
  ['danca', { bracos: [E([0, 3]), D([14, 15])], pernas: 'chute', olhos: 'feliz', boca: 'aberta' }, { bracos: [E([1, 16]), D([14, 2])], pernas: 'aberta', olhos: 'feliz', boca: 'aberta', b: -1 }],
  ['continencia', { bracos: [E([2, 16]), D([10, 5])], boca: 'reta' }, { bracos: [E([2, 16]), D([10, 5])], boca: 'sorriso', extra: brilho(16, 3) }],
  ['confiante', { bracos: [E([7, 14]), D([7, 13])], pernas: 'aberta', olhos: 'piscando' }, { bracos: [E([7, 14]), D([7, 13])], pernas: 'aberta', olhos: 'piscando', b: 1 }],
  ['paz', { bracos: [E([2, 16]), D([13, 5])], olhos: 'piscando', boca: 'aberta', extra: (t) => { P(t, 13, 4, base(LOOK.pele)); P(t, 15, 4, base(LOOK.pele)); } }, { bracos: [E([2, 16]), D([13, 5])], olhos: 'piscando', boca: 'aberta', extra: (t) => { P(t, 13, 4, base(LOOK.pele)); P(t, 15, 4, base(LOOK.pele)); brilho(17, 2)(t); } }],
];

const DERROTA = [
  ['cabeca-baixa', { bracos: [E([2, 17]), D([12, 17])], olhos: 'fechado', boca: 'triste', baixa: true }, { bracos: [E([2, 17]), D([12, 17])], olhos: 'fechado', boca: 'triste', baixa: true, b: 1 }],
  ['ajoelhado', { bracos: [E([2, 21]), D([12, 21])], pernas: 'ajoelhado', b: 3, olhos: 'triste', boca: 'triste', baixa: true }, { bracos: [E([2, 21]), D([12, 21])], pernas: 'ajoelhado', b: 3, olhos: 'fechado', boca: 'triste', baixa: true }],
  ['sentado', { bracos: [E([2, 18]), D([12, 18])], pernas: 'sentado', b: 4, olhos: 'triste', boca: 'reta' }, { bracos: [E([2, 18]), D([12, 18])], pernas: 'sentado', b: 5, olhos: 'fechado', boca: 'reta' }],
  ['mao-na-testa', { bracos: [E([2, 17]), D([8, 6])], olhos: 'fechado', boca: 'triste' }, { bracos: [E([2, 17]), D([7, 6])], olhos: 'fechado', boca: 'triste', b: 1, extra: gota }],
  ['chorando', { bracos: [E([4, 10]), D([10, 10])], olhos: 'fechado', boca: 'aberta', extra: lagrimas(0) }, { bracos: [E([4, 10]), D([10, 10])], olhos: 'fechado', boca: 'aberta', b: 1, extra: lagrimas(1) }],
  ['maos-na-cabeca', { bracos: [E([1, 4]), D([13, 4])], olhos: 'x', boca: 'o' }, { bracos: [E([2, 4]), D([12, 4])], olhos: 'x', boca: 'o', b: 1 }],
  ['ombros-caidos', { bracos: [E([-1, 15]), D([15, 15])], olhos: 'triste', boca: 'reta' }, { bracos: [E([-1, 16]), D([15, 16])], olhos: 'fechado', boca: 'reta', b: 1 }],
  ['abracando-joelhos', { bracos: [E([4, 19]), D([10, 19])], pernas: 'sentado', b: 5, olhos: 'triste', boca: 'triste', baixa: true }, { bracos: [E([4, 19]), D([10, 19])], pernas: 'sentado', b: 6, olhos: 'fechado', boca: 'triste', baixa: true }],
  ['chutando-pedra', { bracos: [E([2, 17]), D([12, 17])], pernas: 'normal', olhos: 'triste', boca: 'reta', baixa: true, extra: (t) => P(t, 16, 21, tom('pedra', 1)) }, { bracos: [E([2, 17]), D([12, 17])], pernas: 'chute', olhos: 'triste', boca: 'reta', baixa: true, extra: (t) => P(t, 19, 18, tom('pedra', 1)) }],
  ['emburrado', { bracos: [E([7, 14]), D([7, 13])], olhos: 'triste', boca: 'triste', extra: nuvem(0) }, { bracos: [E([7, 14]), D([7, 13])], olhos: 'fechado', boca: 'triste', b: 1, extra: nuvem(1) }],
];

export const NOMES = { vitoria: VITORIA.map(([n]) => n), derrota: DERROTA.map(([n]) => n) };

export default function () {
  return ['vermelho', 'azul'].map((time) => {
    const L = { ...LOOK, time };
    const quadros = {}, animacoes = {};
    for (const [tipo, lista] of [['vitoria', VITORIA], ['derrota', DERROTA]]) {
      lista.forEach(([, q0, q1], i) => {
        animacoes[`${tipo}-${i}`] = [0, 1].map((f) => { const n = `${tipo}-${i}-${f}`; quadros[n] = pose(L, f ? q1 : q0); return n; });
      });
    }
    return { nome: `personagens/poses-${time}`, quadros, animacoes, ancora: { x: 0.5, y: 1 }, fps: 4, colunas: 10, zoomPrevia: 5 };
  });
}
