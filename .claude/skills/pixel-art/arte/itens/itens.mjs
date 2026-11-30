// =====================================================================
//  ITENS: espada, machado, picareta, pistola, shotgun, sniper, binóculo, bomba, arco, baú, coração (vida), poção de vida.
//  16 x 16, âncora no centro. Poção de outra cor: pocao('<rampa>'). Contorno escuro, luz de cima/esquerda.
//  Armas na diagonal (cabo embaixo/esquerda), do jeito que aparecem na barra e no chão.
// =====================================================================
import { sprite, base, tom, TINTA } from '../../kit/pixel.mjs';

const S = 16;
const brilho = (t, pts) => pts.forEach(([x, y]) => t.p(x, y, '#ffffff'));

function pocao(rampa) {
  return sprite(S, S, (t) => {
    t.e(8, 10, 5, 4.6, base('tecidoBranco'));         // vidro
    t.r(6, 3, 4, 4, base('tecidoBranco'));
    t.e(8, 11, 4, 3.4, base(rampa));                  // líquido
    t.r(5, 9, 6, 1, tom(rampa, 0));
    t.r(6, 1, 4, 2, base('madeira'));                 // rolha
  }, { depois: (t) => brilho(t, [[5, 8], [5, 9], [7, 4]]) });
}

const bau = () => sprite(S, S, (t) => {
  t.r(2, 7, 12, 7, base('madeira'));                  // caixa
  t.e(8, 6.5, 6, 3.5, base('madeira')); t.r(2, 6, 12, 2, base('madeira'));   // tampa curva
  t.r(2, 8, 12, 1, tom('madeira', 3));                // fresta da tampa
  t.r(4, 3, 1, 11, base('ouro')); t.r(11, 3, 1, 11, base('ouro'));
  t.r(7, 8, 2, 3, base('metal')); t.p(7, 9, TINTA);   // fechadura
});

const espada = () => sprite(S, S, (t) => {
  for (let i = 0; i < 9; i++) { t.r(5 + i, 9 - i, 2, 1, base('metal')); t.p(6 + i, 9 - i, tom('metal', 0)); }
  t.p(14, 1, tom('metal', 0));
  t.linha(3, 9, 7, 13, base('ouro')); t.linha(4, 9, 7, 12, base('ouro'));   // guarda
  t.linha(2, 13, 4, 11, base('couro')); t.linha(3, 13, 5, 11, base('couro'));  // cabo
  t.r(1, 14, 2, 1, base('ouro'));
});

const picareta = () => sprite(S, S, (t) => {
  t.linha(3, 14, 11, 4, base('madeira')); t.linha(4, 14, 12, 4, base('madeira'));
  t.poli([[4, 2], [9, 1], [14, 4], [15, 8], [12, 5], [8, 3.5], [4, 4]], base('metal'));
  t.r(10, 2, 3, 3, tom('metal', 2));
});

const pistola = () => sprite(S, S, (t) => {
  t.r(2, 5, 11, 3, base('metal')); t.r(12, 5, 2, 2, base('metal'));
  t.r(3, 4, 6, 1, tom('metal', 0));
  t.poli([[4, 8], [8, 8], [7, 13], [3, 13]], base('madeira'));
  t.r(8, 8, 2, 2, base('calca'));                    // gatilho
  t.r(13, 6, 1, 1, TINTA);
});

const bomba = () => sprite(S, S, (t) => {
  t.e(7.5, 9.5, 5, 5, base('calca'));
  t.r(9, 3, 3, 3, base('metal'));
  t.linha(11, 3, 13, 1, base('couro'));
}, { depois: (t) => { brilho(t, [[5, 7], [6, 6]]); t.p(14, 0, tom('fogo', 0)); t.p(13, 0, tom('fogo', 1)); t.p(14, 1, tom('fogo', 2)); } });

// arco em ")" com a flecha armada apontando pra direita (o jogo gira pra mira); corda e flecha finas vão depois do sombrear
const arco = () => sprite(S, S, (t) => {
  const P = [[5, 1], [8, 2], [10, 4], [11, 6], [11, 9], [10, 11], [8, 13], [5, 14]];
  for (let i = 0; i < P.length - 1; i++) { t.linha(P[i][0], P[i][1], P[i + 1][0], P[i + 1][1], base('madeira')); t.linha(P[i][0] + 1, P[i][1], P[i + 1][0] + 1, P[i + 1][1], base('madeira')); }
  t.r(10, 6, 3, 4, base('couro'));                    // empunhadura
}, { depois: (t) => {
  t.linha(5, 1, 5, 14, tom('tecidoBranco', 1));       // corda
  t.r(4, 7, 11, 1, tom('madeira', 1));                // haste da flecha
  t.r(2, 6, 3, 1, tom('vermelho', 1)); t.r(2, 8, 3, 1, tom('vermelho', 1)); t.r(3, 7, 1, 1, tom('vermelho', 0));   // penas
  t.r(14, 6, 1, 3, tom('metal', 1)); t.p(15, 7, tom('metal', 0)); t.p(13, 7, tom('metal', 2));   // ponta
} });

// bateria: corpo verde com polo de cima, etiqueta e raio amarelo (é o item que liga a mineradora)
const bateria = () => sprite(S, S, (t) => {
  t.r(3, 4, 10, 11, base('verde'));
  t.r(6, 2, 4, 2, base('metal'));                     // polo
  t.r(3, 4, 10, 2, tom('verde', 0));
  t.r(3, 12, 10, 3, tom('verde', 2));
  t.r(4, 7, 8, 4, base('tecidoBranco'));              // etiqueta
}, { depois: (t) => { t.poli([[8, 7], [6, 9], [8, 9], [7, 11], [10, 8], [8, 8]], '#ffc43a'); } });

// C4: tijolo de explosivo com fita vermelha, visor do timer e fios saindo pra uma antena
const c4 = () => sprite(S, S, (t) => {
  t.r(2, 6, 12, 7, base('tecidoBranco'));              // bloco
  t.r(2, 8, 12, 1, base('vermelho')); t.r(2, 11, 12, 1, base('vermelho'));   // fitas
  t.r(10, 4, 4, 2, base('calca'));                    // visor do timer
  t.linha(5, 6, 5, 3, base('couro')); t.linha(5, 3, 8, 2, base('couro'));    // fio
}, { depois: (t) => { t.p(11, 4, tom('verde', 0)); t.p(13, 4, tom('verde', 1)); t.p(8, 2, tom('fogo', 0)); t.p(4, 7, '#ffffff'); } });

// detonador: caixa de metal com o botão vermelho grande e uma antena (é o que o boneco segura com a C4)
const detonador = () => sprite(S, S, (t) => {
  t.r(4, 7, 9, 7, base('metal'));                     // caixa
  t.r(7, 3, 3, 4, base('metal'));                     // topo
  t.e(8.5, 5, 2, 1.6, base('vermelho'));              // botão
  t.linha(12, 7, 14, 1, base('metal'));               // antena
  t.r(5, 11, 3, 2, base('calca'));                    // visor
}, { depois: (t) => { t.p(8, 4, tom('vermelho', 0)); t.p(14, 0, tom('fogo', 0)); t.p(5, 8, '#ffffff'); } });

// lápide: pedra arredondada com uma cruz e um montinho de terra na frente (fica no lugar de quem morreu)
const lapide = () => sprite(S, S, (t) => {
  t.e(8, 14, 6.5, 1.6, base('chao'));                       // terra
  t.r(4, 6, 8, 8, base('metal')); t.e(8, 6, 4, 3, base('metal'));   // pedra
  t.r(7, 5, 2, 6, tom('metal', 3)); t.r(5, 7, 6, 2, tom('metal', 3)); // cruz
  t.r(3, 13, 10, 1, base('chao')); t.p(5, 12, tom('chao', 0)); t.p(10, 13, tom('chao', 0));
});

const coracao = () => sprite(S, S, (t) => {
  t.e(5, 6, 3.6, 3.4, base('vermelho')); t.e(11, 6, 3.6, 3.4, base('vermelho'));
  t.poli([[1.6, 7], [14.4, 7], [8, 14]], base('vermelho'));
}, { depois: (t) => brilho(t, [[4, 4], [3, 5]]) });

// sniper (rifle de caçador): coronha de madeira, cano longo de metal até a ponta e a luneta preta em cima, com a lente azul brilhando
const sniper = () => sprite(S, S, (t) => {
  t.poli([[0, 9], [5, 9], [5, 11], [2, 13], [0, 13]], base('madeira'));  // coronha
  t.r(5, 9, 5, 2, base('madeira'));                                     // guarda-mão de madeira
  t.r(5, 8, 6, 1, base('metal'));                                       // culatra
  t.r(9, 8, 7, 1, base('metal'));                                       // cano longo e fino
  t.r(5, 5, 6, 2, base('calca'));                                       // luneta
  t.r(10, 4, 2, 4, base('calca'));                                      // boca larga da luneta (frente)
  t.r(7, 11, 1, 2, base('calca'));                                      // gatilho
}, { depois: (t) => { t.r(11, 5, 1, 2, tom('magia', 1)); t.p(11, 5, '#ffffff'); t.p(15, 8, TINTA); } });

// binóculo: dois tubos escuros lado a lado, ponte no meio, lentes azuis grandes na frente e alça de couro
const binoculo = () => sprite(S, S, (t) => {
  t.r(2, 4, 5, 9, base('calca')); t.r(9, 4, 5, 9, base('calca'));      // tubos
  t.r(2, 3, 5, 2, base('metal')); t.r(9, 3, 5, 2, base('metal'));      // oculares
  t.r(7, 6, 2, 3, base('metal'));                                       // ponte
  t.e(4.5, 11.5, 2.2, 1.6, base('magia')); t.e(11.5, 11.5, 2.2, 1.6, base('magia'));   // lentes
  t.linha(1, 6, 0, 10, base('couro')); t.linha(15, 6, 15, 10, base('couro'));          // alça
}, { depois: (t) => brilho(t, [[3, 11], [10, 11], [3, 5], [10, 5]]) });

// machado: cabo de madeira longo na diagonal (de baixo/esquerda pra cima/direita) e a lâmina larga em meia-lua no alto,
// com o fio claro do lado de fora: de longe é a silhueta de machado de lenhador
const machado = () => sprite(S, S, (t) => {
  t.linha(2, 14, 11, 5, base('madeira')); t.linha(3, 14, 12, 5, base('madeira'));   // cabo
  t.r(1, 14, 2, 1, base('couro'));                                                   // ponta do cabo com couro
  t.poli([[9, 1], [13, 0], [15, 3], [15, 8], [12, 7], [10, 5]], base('metal'));     // lâmina em meia-lua
  t.r(10, 4, 3, 3, tom('metal', 2));                                                  // olho do machado (onde entra o cabo)
}, { depois: (t) => { t.linha(13, 0, 15, 3, tom('metal', 0)); t.linha(15, 3, 15, 8, tom('metal', 0)); t.p(14, 2, '#ffffff'); } });

// shotgun: dois canos grossos empilhados, a bomba (pump) de madeira embaixo do cano e a coronha de madeira; aponta pra direita
const shotgun = () => sprite(S, S, (t) => {
  t.poli([[0, 8], [4, 8], [4, 11], [1, 13], [0, 13]], base('madeira'));  // coronha
  t.r(4, 7, 3, 4, base('metal'));                                        // culatra
  t.r(7, 5, 9, 2, base('metal'));                                        // cano de cima
  t.r(7, 8, 9, 2, base('metal'));                                        // cano de baixo
  t.r(9, 10, 5, 2, base('madeira'));                                     // bomba (pump) embaixo
  t.r(5, 11, 1, 2, base('calca'));                                       // gatilho
}, { depois: (t) => {
  t.r(7, 7, 9, 1, TINTA);                                                // fresta entre os dois canos
  t.r(15, 5, 1, 2, TINTA); t.r(15, 8, 1, 2, TINTA);                      // as duas bocas
  t.r(8, 5, 6, 1, tom('metal', 0)); t.r(8, 8, 6, 1, tom('metal', 0));
  t.r(10, 10, 3, 1, tom('madeira', 0));
} });

export const ITENS = () => ({
  espada: espada(), picareta: picareta(), pistola: pistola(), bomba: bomba(), arco: arco(), bateria: bateria(), lapide: lapide(), c4: c4(), detonador: detonador(), sniper: sniper(), binoculo: binoculo(), machado: machado(), shotgun: shotgun(),
  bau: bau(), coracao: coracao(), 'pocao-vida': pocao('vermelho'),
});

export default function () {
  return [{ nome: 'itens/itens', quadros: ITENS(), ancora: { x: 0.5, y: 0.5 }, colunas: 8, zoomPrevia: 8 }];
}
