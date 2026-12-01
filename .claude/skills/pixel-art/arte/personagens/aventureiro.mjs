// =====================================================================
//  AVENTUREIRO: o boneco do jogador, 16 x 24 (1 tile de largura; a cabeça passa pro tile de cima).
//  Âncora nos pés (x 0.5, y 1). Bandana e túnica na cor do time (sai uma folha por time).
//  Animações: <dir>-parado (2 quadros) e <dir>-andar (4 quadros), dir = baixo | cima | direita | esquerda.
//  Mão da arma (pra o jogo pendurar a arma): baixo/cima x 13, direita x 9, y 15 (no quadro parado).
// =====================================================================
import { sprite, sombraChao, base, tom, TINTA, PALETA, novaRampa } from '../../kit/pixel.mjs';

// Pedra das armaduras (be37): cinza quente, mais clara que a pedra roxa da caverna
// (senão o boneco some no chão). Sombra puxando pro roxo, como as outras rampas.
novaRampa('pedraArmadura', ['#ece4d4', '#b4aa98', '#7a7068', '#4a4250']);
const PEDRA = 'pedraArmadura';

// troque aqui pra criar outro personagem com o mesmo corpo
export const LOOK = { pele: 'pele', cabelo: 'cabeloCastanho', time: 'vermelho', calca: 'calca', bota: 'couro', cinto: 'couro' };

// passo do ciclo de andar: [perna esquerda, perna direita] (+1 = pé à frente/abaixo), sobe-desce do corpo
const PASSO = [[1, -1, 0], [0, 0, -1], [-1, 1, 0], [0, 0, -1]];

function frente(L, f, andando) {
  const [pe, pd, sobe] = andando ? PASSO[f] : [0, 0, f === 1 ? 1 : 0];
  return sprite(16, 24, (t) => {
    const b = sobe;                                    // tronco e cabeça descem/sobem juntos
    // pernas e botas (presas ao chão)
    t.r(5, 18, 2, 3 + pe, base(L.calca)); t.r(9, 18, 2, 3 + pd, base(L.calca));
    t.r(4, 20 + pe, 3, 2, base(L.bota)); t.r(9, 20 + pd, 3, 2, base(L.bota));
    // braços nus com manga curta; balançam ao contrário das pernas
    t.r(2, 12 + b - pd, 2, 4, base(L.pele)); t.r(12, 12 + b - pe, 2, 4, base(L.pele));
    t.r(2, 12 + b - pd, 2, 1, tom(L.time, 2)); t.r(12, 12 + b - pe, 2, 1, tom(L.time, 2));
    // túnica
    t.r(4, 12 + b, 8, 6, base(L.time)); t.r(3, 17 + b, 10, 1, base(L.time));
    t.r(4, 15 + b, 8, 1, base(L.cinto)); t.r(7, 15 + b, 2, 1, tom('ouro', 1));
    t.r(7, 12 + b, 2, 1, tom(L.pele, 2));             // pescoço
    if (L.armadura) armaduraFrente(t, L, b, pe, pd);
    // cabeça
    t.e(8, 6.5 + b, 6.5, 5.6, base(L.cabelo));
    t.r(3, 7 + b, 10, 4, base(L.pele)); t.r(4, 11 + b, 8, 1, base(L.pele));
    t.r(3, 6 + b, 10, 1, base(L.cabelo));              // franja
    t.r(4, 7 + b, 1, 1, base(L.cabelo)); t.r(11, 7 + b, 1, 1, base(L.cabelo));
    t.r(2, 4 + b, 12, 2, base(L.time));                 // bandana
    // rosto (cores fora das rampas: não são sombreadas)
    t.r(5, 8 + b, 1, 2, TINTA); t.r(10, 8 + b, 1, 2, TINTA);
    t.p(5, 8 + b, '#3a2c50'); t.p(10, 8 + b, '#3a2c50');
    t.p(4, 10 + b, tom('rosa', 0)); t.p(11, 10 + b, tom('rosa', 0));
    t.r(7, 10 + b, 2, 1, tom(L.pele, 2));
    t.r(5, 1 + b, 3, 1, tom(L.cabelo, 0)); t.r(4, 2 + b, 2, 1, tom(L.cabelo, 0)); t.p(10, 2 + b, tom(L.cabelo, 0));   // brilho do cabelo
  }, { luz: 'cima', depois: (t) => sombraChao(t, 8, 22.4, 5.5, 1.8) });
}

function costas(L, f, andando) {
  const [pe, pd, sobe] = andando ? PASSO[f] : [0, 0, f === 1 ? 1 : 0];
  return sprite(16, 24, (t) => {
    const b = sobe;
    t.r(5, 18, 2, 3 + pd, base(L.calca)); t.r(9, 18, 2, 3 + pe, base(L.calca));
    t.r(4, 20 + pd, 3, 2, base(L.bota)); t.r(9, 20 + pe, 3, 2, base(L.bota));
    t.r(2, 12 + b - pe, 2, 4, base(L.pele)); t.r(12, 12 + b - pd, 2, 4, base(L.pele));
    t.r(2, 12 + b - pe, 2, 1, tom(L.time, 2)); t.r(12, 12 + b - pd, 2, 1, tom(L.time, 2));
    t.r(4, 12 + b, 8, 6, base(L.time)); t.r(3, 17 + b, 10, 1, base(L.time));
    t.r(4, 15 + b, 8, 1, base(L.cinto));
    if (L.armadura) armaduraCostas(t, L, b, pe, pd);
    t.e(8, 6.5 + b, 6.5, 5.6, base(L.cabelo));
    t.r(4, 11 + b, 8, 1, base(L.cabelo));
    t.r(2, 4 + b, 12, 2, base(L.time));
    // nó da bandana com as pontas balançando
    t.r(7, 6 + b, 2, 1, tom(L.time, 2));
    t.p(7 - (f % 2), 7 + b, tom(L.time, 1)); t.p(9, 7 + b + (f % 2), tom(L.time, 1));
    t.r(4, 8 + b, 1, 2, tom(L.cabelo, 2)); t.r(7, 9 + b, 1, 2, tom(L.cabelo, 2)); t.r(10, 8 + b, 1, 2, tom(L.cabelo, 2));   // mechas
    t.r(5, 1 + b, 3, 1, tom(L.cabelo, 0)); t.r(4, 2 + b, 2, 1, tom(L.cabelo, 0));
  }, { luz: 'cima', depois: (t) => sombraChao(t, 8, 22.4, 5.5, 1.8) });
}

function lado(L, f, andando) {
  // perna da frente e de trás: deslocamento em x (passada)
  const PASSADA = [[2, -2, 0], [0, 0, -1], [-2, 2, 0], [0, 0, -1]];
  const [pf, pt, sobe] = andando ? PASSADA[f] : [0, 0, f === 1 ? 1 : 0];
  return sprite(16, 24, (t) => {
    const b = sobe;
    // perna de trás (mais escura), depois a da frente
    t.r(7 + pt, 18, 2, 3, tom(L.calca, 2)); t.r(7 + pt, 20, 3, 2, tom(L.bota, 2));
    t.r(7 + pf, 18, 2, 3, base(L.calca)); t.r(7 + pf, 20, 3, 2, base(L.bota));
    // braço de trás aparece um pouco
    t.r(10 - pf / 2, 12 + b, 2, 3, tom(L.pele, 2));
    t.r(5, 12 + b, 6, 6, base(L.time)); t.r(4, 17 + b, 8, 1, base(L.time));
    t.r(5, 15 + b, 6, 1, base(L.cinto));
    if (L.armadura) armaduraLado(t, L, b, pf, pt);
    // cabeça de perfil olhando pra direita
    t.e(7.5, 6.5 + b, 6, 5.6, base(L.cabelo));
    t.r(8, 7 + b, 5, 4, base(L.pele)); t.r(7, 9 + b, 1, 2, base(L.pele)); t.r(8, 11 + b, 4, 1, base(L.pele));
    t.r(13, 9 + b, 1, 1, base(L.pele));                 // nariz
    t.r(8, 6 + b, 5, 1, base(L.cabelo)); t.r(8, 7 + b, 1, 1, base(L.cabelo));
    t.r(2, 4 + b, 12, 2, base(L.time));
    t.r(1, 6 + b, 2, 1, tom(L.time, 1)); t.r(0, 7 + b + (f % 2), 2, 1, tom(L.time, 1));   // ponta da bandana voando
    t.r(11, 8 + b, 1, 2, TINTA); t.p(11, 8 + b, '#3a2c50');
    t.p(10, 10 + b, tom('rosa', 0));
    t.p(12, 10 + b, tom(L.pele, 2));
    t.r(5, 1 + b, 4, 1, tom(L.cabelo, 0)); t.r(4, 2 + b, 2, 1, tom(L.cabelo, 0)); t.r(3, 7 + b, 1, 2, tom(L.cabelo, 2));
    // braço da frente balançando ao contrário da perna da frente
    const ax = 7 - pf / 2;
    t.r(ax, 12 + b, 2, 1, tom(L.time, 2)); t.r(ax, 13 + b, 2, 3, base(L.pele));
    if (L.armadura) bracoLado(t, L, b, ax);
  }, { depois: (t) => sombraChao(t, 8, 22.4, 5, 1.8) });
}

// ---- armaduras de pedra (be37): leve = peitoral; média = + ombreiras e caneleiras;
// pesada = placas no corpo todo. A cor do time fica na bandana e numa faixa no peito.
const pesoDe = (L) => ({ leve: 1, media: 2, pesada: 3 })[L.armadura];

function armaduraFrente(t, L, b, pe, pd) {
  const peso = pesoDe(L);
  if (peso === 3) {
    t.r(5, 18, 2, 2 + pe, base(PEDRA)); t.r(9, 18, 2, 2 + pd, base(PEDRA));        // coxotes
    t.r(1, 12 + b - pd, 3, 4, base(PEDRA)); t.r(12, 12 + b - pe, 3, 4, base(PEDRA)); // braços cobertos
  } else if (peso === 2) {
    t.r(5, 19, 2, 1 + pe, base(PEDRA)); t.r(9, 19, 2, 1 + pd, base(PEDRA));        // caneleiras
  }
  // peitoral: cobre mais quanto mais pesada
  if (peso === 1) t.r(5, 12 + b, 6, 3, base(PEDRA));
  else t.r(4, 12 + b, 8, peso === 3 ? 6 : 3, base(PEDRA));
  if (peso >= 2) { t.r(1, 11 + b - pd, 4, 2, base(PEDRA)); t.r(11, 11 + b - pe, 4, 2, base(PEDRA)); }   // ombreiras
  // faixa do time no peito e as junções das placas
  t.r(7, 13 + b, 2, peso === 3 ? 4 : 2, tom(L.time, 1));
  t.r(5, 14 + b, 2, 1, tom(PEDRA, 2)); t.r(9, 14 + b, 2, 1, tom(PEDRA, 2));
  if (peso === 3) t.r(4, 15 + b, 8, 1, tom(PEDRA, 2));
  // lascas da pedra
  t.p(5, 12 + b, tom(PEDRA, 0)); t.p(10, 13 + b, tom(PEDRA, 3));
  if (peso === 3) { t.p(5, 16 + b, tom(PEDRA, 3)); t.p(10, 17 + b, tom(PEDRA, 0)); t.p(2, 14 + b - pd, tom(PEDRA, 2)); t.p(13, 14 + b - pe, tom(PEDRA, 2)); }
}

function armaduraCostas(t, L, b, pe, pd) {
  const peso = pesoDe(L);
  if (peso === 3) {
    t.r(5, 18, 2, 2 + pd, base(PEDRA)); t.r(9, 18, 2, 2 + pe, base(PEDRA));
    t.r(1, 12 + b - pe, 3, 4, base(PEDRA)); t.r(12, 12 + b - pd, 3, 4, base(PEDRA));
  } else if (peso === 2) {
    t.r(5, 19, 2, 1 + pd, base(PEDRA)); t.r(9, 19, 2, 1 + pe, base(PEDRA));
  }
  if (peso === 1) t.r(5, 12 + b, 6, 3, base(PEDRA));
  else t.r(4, 12 + b, 8, peso === 3 ? 6 : 3, base(PEDRA));
  if (peso >= 2) { t.r(1, 11 + b - pe, 4, 2, base(PEDRA)); t.r(11, 11 + b - pd, 4, 2, base(PEDRA)); }
  t.r(7, 12 + b, 2, peso === 3 ? 5 : 3, tom(PEDRA, 2));                                 // espinha da placa
  if (peso === 3) t.r(4, 15 + b, 8, 1, tom(L.time, 1));                                  // faixa do time
  t.p(5, 13 + b, tom(PEDRA, 3)); t.p(10, 12 + b, tom(PEDRA, 0));                         // lascas
}

function armaduraLado(t, L, b, pf, pt) {
  const peso = pesoDe(L);
  if (peso === 3) { t.r(7 + pt, 18, 2, 2, tom(PEDRA, 2)); t.r(7 + pf, 18, 2, 2, base(PEDRA)); }
  else if (peso === 2) t.r(7 + pf, 19, 2, 1, base(PEDRA));
  if (peso === 1) t.r(6, 12 + b, 5, 3, base(PEDRA));
  else t.r(5, 12 + b, 6, peso === 3 ? 6 : 3, base(PEDRA));
  t.r(10, 13 + b, 1, peso === 3 ? 4 : 2, tom(L.time, 1));                               // faixa do time na frente
  if (peso === 3) t.r(5, 15 + b, 6, 1, tom(PEDRA, 2));
  t.p(6, 13 + b, tom(PEDRA, 3));                                                           // lasca
}

// braço da frente no perfil (desenhado por cima do corpo): ombreira e braçadeira
function bracoLado(t, L, b, ax) {
  const peso = pesoDe(L);
  if (peso >= 2) t.r(ax - 1, 11 + b, 4, 2, base(PEDRA));
  if (peso === 3) t.r(ax, 13 + b, 2, 3, base(PEDRA));
}

export function quadrosDe(L) {
  const quadros = {}, animacoes = {};
  for (const [dir, fn] of [['baixo', frente], ['cima', costas], ['direita', lado]]) {
    animacoes[`${dir}-parado`] = [0, 1].map((f) => { const n = `${dir}-parado-${f}`; quadros[n] = fn(L, f, false); return n; });
    animacoes[`${dir}-andar`] = [0, 1, 2, 3].map((f) => { const n = `${dir}-andar-${f}`; quadros[n] = fn(L, f, true); return n; });
  }
  for (const n of Object.keys(quadros).filter((k) => k.startsWith('direita'))) quadros[n.replace('direita', 'esquerda')] = quadros[n].espelhada();
  for (const a of ['parado', 'andar']) animacoes[`esquerda-${a}`] = animacoes[`direita-${a}`].map((n) => n.replace('direita', 'esquerda'));
  return { quadros, animacoes };
}

export default function () {
  return ['vermelho', 'azul'].map((time) => {
    const { quadros, animacoes } = quadrosDe({ ...LOOK, time });
    return { nome: `personagens/aventureiro-${time}`, quadros, animacoes, ancora: { x: 0.5, y: 1 }, fps: 8, colunas: 12 };
  });
}
export { PALETA };
