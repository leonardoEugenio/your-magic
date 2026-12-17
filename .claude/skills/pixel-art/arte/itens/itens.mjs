// =====================================================================
//  ITENS: espada, machado, picareta, pistola, shotgun, sniper, binóculo, bomba, arco, armazém, coração (vida), poção de vida.
//  16 x 16, âncora no centro. Poção de outra cor: pocao('<rampa>'). Contorno escuro, luz de cima/esquerda.
//  Armas na diagonal (cabo embaixo/esquerda), do jeito que aparecem na barra e no chão.
// =====================================================================
import { sprite, base, tom, TINTA, novaRampa, Tela } from '../../kit/pixel.mjs';
import { aglomerado, contornar, faisca } from '../../kit/minerio.mjs';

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

// armazém (ícone da loja e do quadro do armazém): caixote com um barril ao lado, sem a cor do time.
const armazem = () => sprite(S, S, (t) => {
  t.r(1, 7, 9, 8, base('madeira'));                   // caixote grande
  t.r(2, 2, 6, 5, base('madeira'));                   // caixote pequeno em cima
  t.e(12, 10.5, 3, 4.5, base('metal'));               // barril
}, { depois: (t) => {
  t.r(1, 7, 9, 1, tom('madeira', 0)); t.r(2, 2, 6, 1, tom('madeira', 0)); t.r(1, 14, 9, 1, tom('madeira', 3)); t.r(2, 6, 6, 1, tom('madeira', 2));
  t.linha(2, 8, 9, 13, tom('madeira', 2)); t.linha(9, 8, 2, 13, tom('madeira', 2));
  t.r(1, 10, 9, 2, base('ouro')); t.r(1, 10, 9, 1, tom('ouro', 0)); t.r(1, 11, 9, 1, tom('ouro', 2));   // cinta dourada
  t.r(10, 7, 4, 1, tom('metal', 0)); t.r(10, 9, 4, 1, tom('metal', 2)); t.r(10, 12, 4, 1, tom('metal', 2)); t.p(10, 8, '#ffffff');
} });

// poções de vida (be40): pequena, média e grande. Mesma rampa vermelha do coração (vida); o que muda é o frasco,
// pra ler o tamanho de relance: pequena = frasquinho baixo e redondo, média = frasco redondo de gargalo curto,
// grande = garrafão que ocupa o quadro todo, com a etiqueta branca de uma cruz.
const pocaoVida = (tam) => sprite(S, S, (t) => {
  const R = 'vermelho';
  if (tam === 1) {
    t.e(8, 12, 3.4, 3, base('tecidoBranco'));                         // vidro
    t.r(7, 7, 2, 3, base('tecidoBranco'));                            // gargalo
    t.e(8, 12.5, 2.6, 2.3, base(R));                                  // líquido
    t.r(7, 6, 2, 2, base('madeira'));                                 // rolha
  } else if (tam === 2) {
    t.e(8, 10.5, 4.6, 4.4, base('tecidoBranco'));
    t.r(6, 3, 4, 4, base('tecidoBranco'));
    t.e(8, 11, 3.8, 3.6, base(R));
    t.r(6, 2, 4, 2, base('madeira'));
  } else {
    t.e(8, 9.5, 6.6, 5.8, base('tecidoBranco'));                      // garrafão
    t.r(2, 9, 12, 6, base('tecidoBranco'));
    t.r(5, 1, 6, 4, base('tecidoBranco'));                            // gargalo largo
    t.r(3, 8, 10, 6, base(R)); t.e(8, 11, 5.4, 3.6, base(R));         // líquido
    t.r(5, 0, 6, 2, base('madeira'));                                 // rolha grande
  }
}, { depois: (t) => {
  const R = 'vermelho';
  if (tam === 1) { t.r(6, 11, 4, 1, tom(R, 0)); t.p(6, 11, '#ffffff'); }
  else if (tam === 2) { t.r(5, 9, 6, 1, tom(R, 0)); brilho(t, [[5, 8], [5, 10], [7, 4]]); }
  else {
    t.r(3, 8, 10, 1, tom(R, 0));                                      // superfície do líquido
    t.r(5, 9, 6, 5, tom('tecidoBranco', 0)); t.r(5, 13, 6, 1, tom('tecidoBranco', 2));   // etiqueta
    t.r(7, 10, 2, 3, tom(R, 1)); t.r(6, 11, 4, 1, tom(R, 1));                              // cruz de cura
    brilho(t, [[4, 5], [3, 6], [6, 2]]);
  }
} });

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

// arco em ")" com a flecha armada apontando pra direita (o jogo gira pra mira); corda e flecha finas vão depois do sombrear.
// `puxada` (0, 2 ou 4 px): o quanto a corda vem para trás. A corda vira um "V", a flecha recua junto e as pontas do
// arco se curvam para dentro (o arco enverga com a força). arco = solta · arco-puxado-1 = meio · arco-puxado-2 = no máximo.
const arco = (puxada = 0) => sprite(S, S, (t) => {
  const curva = puxada / 2;                                       // as pontas vêm para dentro e para a frente
  const P = [[5 + curva, 1 + curva], [8 + curva / 2, 2 + curva / 2], [10, 4], [11, 6], [11, 9], [10, 11], [8 + curva / 2, 13 - curva / 2], [5 + curva, 14 - curva]];
  for (let i = 0; i < P.length - 1; i++) { t.linha(P[i][0], P[i][1], P[i + 1][0], P[i + 1][1], base('madeira')); t.linha(P[i][0] + 1, P[i][1], P[i + 1][0] + 1, P[i + 1][1], base('madeira')); }
  t.r(10, 6, 3, 4, base('couro'));                                // empunhadura
}, { depois: (t) => {
  const curva = puxada / 2, x = 5 - puxada;
  t.linha(5 + curva, 1 + curva, x, 7, tom('tecidoBranco', 1)); t.linha(x, 8, 5 + curva, 14 - curva, tom('tecidoBranco', 1));   // corda em "V"
  t.r(x, 7, 15 - x - puxada / 2, 1, tom('madeira', 1));           // haste da flecha (da corda até a ponta)
  t.r(x - 2, 6, 3, 1, tom('vermelho', 1)); t.r(x - 2, 8, 3, 1, tom('vermelho', 1)); t.r(x - 1, 7, 1, 1, tom('vermelho', 0));   // penas
  const ponta = 14 - puxada / 2;
  t.r(ponta, 6, 1, 3, tom('metal', 1)); t.p(ponta + 1, 7, tom('metal', 0)); t.p(ponta - 1, 7, tom('metal', 2));   // ponta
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

// mochila (botão do inventário, tecla Tab): bolsa de couro com aba fechada por fivela dourada, bolso na frente e alças
const mochila = () => sprite(S, S, (t) => {
  t.r(3, 4, 10, 11, base('couro'));                                     // corpo
  t.e(8, 4.5, 5, 2.5, base('couro'));                                   // topo arredondado
  t.r(3, 3, 10, 5, base('madeira'));                                    // aba de cima
  t.e(8, 3.5, 5, 2.2, base('madeira'));
  t.r(5, 10, 6, 4, tom('couro', 2));                                    // bolso da frente
  t.r(1, 6, 2, 7, tom('couro', 2)); t.r(13, 6, 2, 7, tom('couro', 2));  // alças nos lados
  t.r(6, 0, 4, 2, tom('couro', 1));                                     // alça de pegar
}, { depois: (t) => { t.r(7, 6, 2, 3, tom('ouro', 1)); t.p(7, 6, tom('ouro', 0)); t.r(5, 10, 6, 1, tom('couro', 1)); t.p(4, 4, tom('madeira', 0)); t.p(5, 3, tom('madeira', 0)); } });

// armadura (o espaço vazio do inventário): peitoral visto de frente, com ombreiras e o vão do pescoço; desenhado claro
// e depois apagado pela tela (fica como "marca d'água" no espaço onde a armadura entra)
const armaduraVazia = () => sprite(S, S, (t) => {
  t.poli([[3, 3], [6, 2], [10, 2], [13, 3], [12, 14], [4, 14]], base('metal'));   // peito
  t.r(1, 3, 4, 4, base('metal')); t.r(11, 3, 4, 4, base('metal'));               // ombreiras
}, { depois: (t) => { t.r(8, 5, 1, 8, tom('metal', 2)); t.r(5, 8, 7, 1, tom('metal', 2)); t.r(6, 2, 5, 2, TINTA); t.r(7, 4, 3, 1, TINTA); t.p(4, 5, '#ffffff'); } });

// armaduras de pedra (be37): peitoral de pedra cinza visto de frente, preso por correias de couro.
// leve = só o peitoral; média = + ombreiras; pesada = ombreiras grandes e a saia de placas.
// As armaduras mais fortes do futuro trocam a rampa (ferro, ouro) e mantêm a forma.
novaRampa('pedraArmadura', ['#ece4d4', '#b4aa98', '#7a7068', '#4a4250']);
const armaduraPedra = (peso) => sprite(S, S, (t) => {
  if (peso === 3) t.r(4, 12, 8, 3, base('pedraArmadura'));                              // saia de placas
  t.poli([[4, 3], [6, 2], [10, 2], [12, 3], [12, peso === 3 ? 12 : 11], [4, peso === 3 ? 12 : 11]], base('pedraArmadura'));   // peito
  if (peso >= 2) { const l = peso === 3 ? 5 : 4; t.r(1, 3, l, peso === 3 ? 5 : 4, base('pedraArmadura')); t.r(15 - l, 3, l, peso === 3 ? 5 : 4, base('pedraArmadura')); }   // ombreiras
  else { t.r(3, 3, 2, 2, base('couro')); t.r(11, 3, 2, 2, base('couro')); }               // alças de couro da leve
}, { depois: (t) => {
  t.r(6, 2, 4, 2, TINTA); t.r(7, 4, 2, 1, TINTA);                                        // vão do pescoço
  t.r(8, 5, 1, peso === 3 ? 7 : 6, tom('pedraArmadura', 2));                              // junção do meio
  t.r(4, 8, 8, 1, tom('couro', 1)); t.p(8, 8, tom('ouro', 1));                            // correia com fivela
  t.p(5, 5, tom('pedraArmadura', 0)); t.p(10, 10, tom('pedraArmadura', 3)); t.p(6, 10, tom('pedraArmadura', 3));   // lascas
  if (peso === 3) { t.r(4, 13, 8, 1, tom('pedraArmadura', 2)); t.p(6, 12, tom('pedraArmadura', 0)); t.p(10, 14, tom('pedraArmadura', 3)); }
  if (peso >= 2) { t.p(2, 4, tom('pedraArmadura', 0)); t.p(13, 6, tom('pedraArmadura', 3)); }
} });

// loja (botão da loja, tecla B): barraquinha de feira com toldo listrado vermelho e branco, balcão de madeira
// e mercadorias no balcão (uma poção e uma moeda dourada); de longe é a silhueta de uma vendinha
const loja = () => sprite(S, S, (t) => {
  t.r(2, 6, 2, 9, base('madeira')); t.r(12, 6, 2, 9, base('madeira'));   // postes
  t.r(1, 10, 14, 4, base('madeira'));                                    // balcão
  t.poli([[1, 5], [3, 1], [13, 1], [15, 5]], base('tecidoBranco'));      // toldo (branco por baixo)
}, { depois: (t) => {
  for (let i = 0; i < 4; i++) {                                          // listras vermelhas em leque, de cima para a borda
    const top = 4 + i * 2.5, bottom = 1 + i * 4;
    t.poli([[top, 1], [top + 1.3, 1], [bottom + 2, 5], [bottom, 5]], tom('vermelho', 1));
  }
  for (let x = 1; x < 15; x += 2) { t.r(x, 5, 2, 1, x % 4 === 1 ? tom('vermelho', 1) : tom('tecidoBranco', 0)); t.p(x + 0.5, 6, x % 4 === 1 ? tom('vermelho', 2) : tom('tecidoBranco', 1)); }   // franja ondulada
  t.r(1, 10, 14, 1, tom('madeira', 0));                                  // tampo claro do balcão
  t.r(5, 8, 2, 2, tom('magia', 1)); t.p(5, 8, '#ffffff');                // poção azul no balcão
  t.r(9, 8, 2, 2, tom('ouro', 1)); t.p(9, 8, tom('ouro', 0));            // moeda dourada
} });

// ---- ícones das telas de sala (menu e lobby) ----
// coroa (o anfitrião da sala): três pontas com joias, aro dourado
const coroa = () => sprite(S, S, (t) => {
  t.poli([[2, 12], [2, 5], [5, 9], [8, 3], [11, 9], [14, 5], [14, 12]], base('ouro'));
  t.r(2, 11, 12, 3, base('ouro'));
}, { depois: (t) => { t.r(2, 12, 12, 1, tom('ouro', 2)); t.p(8, 3, tom('vermelho', 0)); t.r(7, 4, 2, 1, tom('vermelho', 1)); t.p(2, 5, tom('magia', 1)); t.p(14, 5, tom('magia', 1)); t.r(5, 11, 2, 2, tom('vermelho', 1)); t.r(9, 11, 2, 2, tom('verde', 1)); t.p(4, 7, '#ffffff'); } });

// cadeado fechado (sala privada) e aberto (sala pública): corpo dourado com fechadura e a alça de metal
const cadeado = (aberto) => sprite(S, S, (t) => {
  t.r(3, 7, 10, 8, base('ouro'));
  if (aberto) { t.r(9, 1, 2, 6, base('metal')); t.r(9, 1, 5, 2, base('metal')); t.r(12, 1, 2, 4, base('metal')); }
  else { t.r(4, 2, 2, 6, base('metal')); t.r(10, 2, 2, 6, base('metal')); t.r(4, 1, 8, 2, base('metal')); }
}, { depois: (t) => { t.r(7, 9, 2, 2, TINTA); t.r(7.5, 11, 1, 2, TINTA); t.r(3, 7, 10, 1, tom('ouro', 0)); } });

// chave (entrar com o código): cabeça redonda com furo e os dentes
const chave = () => sprite(S, S, (t) => {
  t.e(4.5, 8, 3.5, 3.5, base('ouro'));
  t.r(7, 7, 8, 2, base('ouro'));
  t.r(11, 9, 2, 3, base('ouro')); t.r(14, 9, 1, 2, base('ouro'));
}, { depois: (t) => { t.e(4.5, 8, 1.3, 1.3, TINTA); t.r(7, 7, 8, 1, tom('ouro', 0)); t.p(3, 6, '#ffffff'); } });

// espadas cruzadas (começar a partida)
const espadas = () => sprite(S, S, (t) => {
  t.linha(2, 2, 12, 12, base('metal')); t.linha(3, 2, 13, 12, base('metal'));
  t.linha(13, 2, 3, 12, base('metal')); t.linha(14, 2, 4, 12, base('metal'));
  t.r(10, 11, 4, 2, base('ouro')); t.r(2, 11, 4, 2, base('ouro'));
  t.r(13, 13, 2, 2, base('couro')); t.r(1, 13, 2, 2, base('couro'));
}, { depois: (t) => { t.p(2, 2, '#ffffff'); t.p(14, 2, '#ffffff'); } });

// torreta (loja e inventário): base de aço com a faixa vermelha, cabeça escura e o cano para a direita
const torreta = () => sprite(S, S, (t) => {
  t.r(4, 12, 8, 3, base('metal'));                       // pé
  t.r(2, 10, 12, 3, base('metal'));                      // plataforma
  t.r(3, 11, 10, 1, base('vermelho'));                   // faixa do time
  t.e(7, 7.5, 3.5, 3.5, base('calca'));                  // cabeça redonda
  t.r(9, 6, 6, 3, base('metal'));                        // cano grosso
}, { luz: 'cima-esq', depois: (t) => { t.r(2, 10, 12, 1, tom('metal', 0)); t.r(9, 6, 6, 1, tom('metal', 0)); t.r(6, 7, 2, 2, tom('metal', 1)); t.p(14, 7, TINTA); t.p(5, 5, tom('calca', 0)); } });


// ---- recursos (inventário, baú e loja) ----
// materiais (o recurso de construção): uma pilha com os três materiais de um canteiro, pedra, tábuas de madeira
// e uma barra de metal em cima. Nada de joia: o nome é "materiais" e o desenho é de coisa de obra.
const material = () => sprite(S, S, (t) => {
  t.r(1, 9, 7, 6, base('pedra'));                                         // bloco de pedra
  t.r(8, 10, 7, 5, base('madeira'));                                      // pilha de tábuas
  t.poli([[4, 3], [11, 3], [12, 9], [3, 9]], base('metal'));              // barra de metal por cima
}, { depois: (t) => {
  t.r(4, 3, 7, 1, tom('metal', 0)); t.p(5, 5, '#ffffff'); t.r(4, 7, 8, 1, tom('metal', 2));   // brilho e sombra da barra
  t.r(2, 10, 5, 1, tom('pedra', 0)); t.linha(5, 11, 3, 14, tom('pedra', 3)); t.p(6, 13, tom('pedra', 2));   // topo claro e uma rachadura em diagonal
  t.r(9, 12, 5, 1, tom('madeira', 3)); t.r(9, 14, 5, 1, tom('madeira', 3)); t.r(9, 10, 5, 1, tom('madeira', 0));   // fendas entre as tábuas
} });

// material industrial: um pedaço de pedra com o aglomerado de cristais ciano nascendo dele (o mesmo cristal do
// minério do mapa, de kit/minerio.mjs)
const industrial = () => {
  const t = sprite(S, S, (r) => {
    r.poli([[0, 15], [0, 11], [2, 8], [8, 7], [13, 8], [15, 11], [15, 15]], base('pedra'));
  }, { depois: (r) => { r.r(3, 9, 3, 1, tom('pedra', 0)); r.r(10, 9, 2, 1, tom('pedra', 0)); r.p(11, 12, tom('pedra', 3)); r.p(4, 13, tom('pedra', 3)); r.r(7, 13, 2, 1, tom('pedra', 3)); } });
  const cristais = new Tela(S, S);
  aglomerado(cristais, 0, 10);
  contornar(cristais);
  t.colar(cristais, 0, 0);
  faisca(t, 13, 2);
  return t;
};

// munição leve: três balas pequenas de latão (a da pistola)
const municaoLeve = () => sprite(S, S, (t) => {
  for (const x of [1, 6, 11]) {
    t.r(x, 7, 4, 7, base('ouro'));                                   // estojo
    t.r(x, 4, 4, 3, base('couro'));                                  // ponta de cobre
  }
}, { contorno: true, depois: (t) => {
  for (const x of [1, 6, 11]) { t.r(x, 7, 1, 6, tom('ouro', 0)); t.r(x, 12, 4, 1, tom('ouro', 2)); t.p(x, 4, tom('couro', 0)); }
} });

// munição média: dois cartuchos de calibre médio, genéricos (serve para qualquer arma de munição média):
// ponta de aço arredondada, estojo de latão com a ranhura do meio. Entre a leve (pequena, ponta de cobre)
// e a pesada (um só, grande, com a faixa vermelha).
const municaoMedia = () => sprite(S, S, (t) => {
  for (const x of [2, 9]) {
    t.poli([[x + 2.5, 1], [x + 5, 4], [x + 5, 6], [x, 6], [x, 4]], base('metal'));   // ponta de aço
    t.r(x, 6, 5, 9, base('ouro'));                                                  // estojo de latão
  }
}, { depois: (t) => {
  for (const x of [2, 9]) {
    t.r(x, 6, 5, 1, tom('metal', 3));                                               // base da ponta
    t.r(x, 10, 5, 1, tom('ouro', 2));                                               // ranhura
    t.r(x, 6, 1, 9, tom('ouro', 0)); t.r(x, 14, 5, 1, tom('ouro', 2));
    t.r(x, 3, 1, 3, tom('metal', 0));
  }
} });

// munição pesada: um projétil grande de fuzil (ponta de aço, estojo de latão com uma ranhura)
const municaoPesada = () => sprite(S, S, (t) => {
  t.poli([[7, 0], [11, 5], [11, 7], [5, 7], [5, 5]], base('metal'));  // ponta
  t.r(5, 7, 6, 8, base('ouro'));                                      // estojo
}, { depois: (t) => {
  t.r(5, 7, 6, 1, tom('metal', 3)); t.r(5, 11, 6, 1, tom('ouro', 3)); t.r(5, 7, 1, 8, tom('ouro', 0)); t.r(5, 2, 1, 5, tom('metal', 0));
  t.r(5, 14, 6, 1, tom('ouro', 2));
  t.r(5, 8, 6, 1, tom('vermelho', 1));                                       // faixa vermelha: é a mais pesada
} });

export const ITENS = () => ({
  espada: espada(), picareta: picareta(), pistola: pistola(), bomba: bomba(), arco: arco(), 'arco-puxado-1': arco(2), 'arco-puxado-2': arco(4), bateria: bateria(), lapide: lapide(), c4: c4(), detonador: detonador(), sniper: sniper(), binoculo: binoculo(), machado: machado(), shotgun: shotgun(), mochila: mochila(), loja: loja(), coroa: coroa(), cadeado: cadeado(false), 'cadeado-aberto': cadeado(true), chave: chave(), espadas: espadas(), torreta: torreta(), 'armadura-vazia': armaduraVazia(), 'armadura-leve': armaduraPedra(1), 'armadura-media': armaduraPedra(2), 'armadura-pesada': armaduraPedra(3),
  armazem: armazem(), material: material(), industrial: industrial(), 'municao-leve': municaoLeve(), 'municao-media': municaoMedia(), 'municao-pesada': municaoPesada(), coracao: coracao(), 'pocao-vida': pocao('vermelho'),
  'pocao-vida-pequena': pocaoVida(1), 'pocao-vida-media': pocaoVida(2), 'pocao-vida-grande': pocaoVida(3),
});

export default function () {
  return [{ nome: 'itens/itens', quadros: ITENS(), ancora: { x: 0.5, y: 0.5 }, colunas: 8, zoomPrevia: 8 }];
}
