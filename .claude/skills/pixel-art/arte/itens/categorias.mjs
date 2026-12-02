// =====================================================================
//  CATEGORIAS DA LOJA: um emblema por aba do menu (Todos, Ferramentas, Armas, Munição, Armaduras, Poções, Explosivos, Itens do mundo).
//  16 x 16, contorno escuro, luz de cima/esquerda. Cada um é um objeto que se reconhece sem ler o nome.
// =====================================================================
import { sprite, base, tom, TINTA, novaRampa } from '../../kit/pixel.mjs';

const S = 16;
const brilho = (t, pts) => pts.forEach(([x, y]) => t.p(x, y, '#ffffff'));
novaRampa('aco', ['#f4f8ff', '#b8c4d8', '#7c88a8', '#4a5070']);

// Todos: um baú de tesouro aberto, cheio de ouro (tudo o que a loja tem)
const todos = () => sprite(S, S, (t) => {
  t.r(2, 8, 12, 7, base('madeira'));                                    // corpo
  t.r(2, 3, 12, 4, base('madeira'));                                    // tampa levantada
  t.r(3, 7, 10, 2, base('ouro'));                                       // ouro transbordando
}, { depois: (t) => {
  t.r(2, 3, 12, 1, tom('madeira', 0)); t.r(2, 6, 12, 1, tom('madeira', 3));
  t.r(2, 3, 1, 4, tom('ouro', 1)); t.r(13, 3, 1, 4, tom('ouro', 1));      // cantoneiras da tampa
  t.r(2, 10, 12, 1, tom('madeira', 2)); t.r(2, 13, 12, 1, tom('madeira', 3));
  t.r(2, 8, 1, 7, tom('ouro', 1)); t.r(13, 8, 1, 7, tom('ouro', 1));      // cantoneiras do corpo
  t.r(7, 10, 2, 3, tom('ouro', 1)); t.p(7, 10, tom('ouro', 0)); t.p(8, 11, TINTA);   // fechadura
  t.r(4, 7, 3, 1, tom('ouro', 0)); t.r(9, 7, 4, 1, tom('ouro', 2));      // moedas
  brilho(t, [[5, 7], [11, 6]]); t.p(8, 1, tom('ouro', 0)); t.p(7, 2, tom('ouro', 1)); t.p(9, 2, tom('ouro', 1)); t.p(8, 2, '#ffffff'); t.p(8, 3, tom('ouro', 1));
} });

// Ferramentas: picareta e martelo cruzados
const ferramentas = () => sprite(S, S, (t) => {
  t.linha(2, 14, 12, 4, base('madeira')); t.linha(3, 14, 13, 4, base('madeira'));          // cabo da picareta
  t.poli([[4, 3], [9, 1], [14, 4], [15, 8], [12, 5], [8, 3.5], [4, 5]], base('aco'));      // cabeça da picareta
  t.linha(14, 14, 5, 5, base('couro')); t.linha(13, 14, 4, 5, base('couro'));              // cabo do martelo
  t.r(1, 8, 6, 4, base('aco'));                                                            // cabeça do martelo
}, { depois: (t) => {
  t.r(1, 8, 6, 1, tom('aco', 0)); t.r(1, 11, 6, 1, tom('aco', 3)); t.r(6, 8, 1, 4, tom('aco', 2));
  t.p(5, 3, '#ffffff'); t.r(10, 2, 3, 3, tom('aco', 2));
  t.r(1, 14, 2, 1, tom('ouro', 1));
} });

// Armas: duas espadas cruzadas (lâminas claras, guardas e cabos bem separados)
const armas = () => sprite(S, S, (t) => {
  t.linha(3, 12, 13, 2, base('aco')); t.linha(4, 12, 14, 2, base('aco')); t.linha(3, 11, 13, 1, base('aco'));   // lâmina "/" 
  t.linha(12, 12, 2, 2, base('aco')); t.linha(11, 12, 1, 2, base('aco')); t.linha(12, 11, 2, 1, base('aco'));   // lâmina "\\"
  t.linha(2, 9, 6, 13, base('ouro')); t.linha(3, 9, 7, 13, base('ouro'));                                       // guarda esquerda
  t.linha(13, 9, 9, 13, base('ouro')); t.linha(12, 9, 8, 13, base('ouro'));                                     // guarda direita
  t.r(1, 13, 3, 2, base('couro')); t.r(12, 13, 3, 2, base('couro'));                                            // cabos
}, { depois: (t) => {
  t.p(13, 2, '#ffffff'); t.p(2, 2, '#ffffff'); t.p(12, 3, tom('aco', 0)); t.p(3, 3, tom('aco', 0));
  t.p(1, 14, tom('ouro', 1)); t.p(14, 14, tom('ouro', 1)); t.p(7, 7, tom('aco', 2)); t.p(8, 7, tom('aco', 2));
} });

// Munição: três balas de calibres diferentes, bem separadas (leve, média, pesada)
const municao = () => sprite(S, S, (t) => {
  const bala = (x, topo) => {
    t.r(x, topo + 4, 4, 14 - topo - 3, base('ouro'));                                    // estojo
    t.poli([[x, topo + 4], [x + 1, topo + 1], [x + 3, topo + 1], [x + 4, topo + 4]], base('aco'));   // ponta
  };
  bala(0, 6); bala(6, 1); bala(12, 4);
}, { depois: (t) => {
  for (const [x, topo] of [[0, 6], [6, 1], [12, 4]]) {
    t.r(x, topo + 4, 4, 1, tom('aco', 3)); t.r(x, 14, 4, 1, tom('ouro', 3)); t.r(x, topo + 5, 1, 9 - topo, tom('ouro', 0));
    t.r(x + 3, topo + 5, 1, 9 - topo, tom('ouro', 2)); t.p(x + 1, topo + 2, tom('aco', 0));
  }
  t.r(6, 9, 4, 1, tom('vermelho', 1)); t.r(12, 11, 4, 1, tom('azul', 1)); t.r(0, 11, 4, 1, tom('verde', 1));       // faixa de cada calibre
} });

// Armaduras: escudo de aço com a faixa vermelha e o aro dourado
const armaduras = () => sprite(S, S, (t) => {
  t.poli([[2, 2], [8, 1], [14, 2], [14, 8], [11, 13], [8, 15], [5, 13], [2, 8]], base('ouro'));   // aro
  t.poli([[4, 3.5], [8, 2.5], [12, 3.5], [12, 8], [10, 11.5], [8, 13], [6, 11.5], [4, 8]], base('aco'));
}, { depois: (t) => {
  t.r(7, 3, 2, 10, base('vermelho')); t.r(4, 6, 8, 2, base('vermelho'));                          // cruz vermelha
  t.r(7, 3, 1, 9, tom('vermelho', 0)); t.r(4, 6, 8, 1, tom('vermelho', 0));
  t.r(8, 9, 1, 3, tom('vermelho', 2)); t.r(9, 7, 3, 1, tom('vermelho', 2));
  t.r(2, 2, 12, 1, tom('ouro', 0)); brilho(t, [[5, 4], [3, 3]]);
  t.p(8, 7, tom('ouro', 1));
} });

// Poções: frasco redondo com líquido roxo-azulado, rolha e bolhas
const pocoes = () => sprite(S, S, (t) => {
  t.e(8, 10, 6, 5, base('tecidoBranco'));                           // vidro
  t.r(6, 3, 4, 4, base('tecidoBranco'));                            // gargalo
  t.e(8, 11, 5, 3.6, base('roxo'));                                 // líquido
  t.r(6, 1, 4, 2, base('madeira'));                                 // rolha
}, { depois: (t) => {
  t.r(4, 9, 8, 1, tom('roxo', 0)); t.r(6, 11, 4, 1, tom('roxo', 2));
  brilho(t, [[4, 8], [4, 10], [7, 4]]); t.p(9, 8, tom('roxo', 0)); t.p(11, 7, tom('roxo', 0)); t.p(10, 5, tom('roxo', 1));  // bolhas subindo
  t.p(6, 1, tom('madeira', 0));
} });

// Explosivos: bomba redonda com o pavio aceso e faísca
const explosivos = () => sprite(S, S, (t) => {
  t.e(7, 10, 6, 6, base('calca'));
  t.r(8, 3, 4, 3, base('aco'));
  t.linha(11, 3, 13, 1, base('couro')); t.linha(11, 2, 13, 0, base('couro'));
}, { depois: (t) => {
  brilho(t, [[4, 8], [5, 7], [4, 9]]); t.r(3, 12, 8, 1, tom('calca', 3));
  t.r(8, 3, 4, 1, tom('aco', 0)); t.r(8, 5, 4, 1, tom('aco', 3));
  t.p(14, 0, tom('fogo', 0)); t.p(13, 0, tom('fogo', 1)); t.p(15, 0, tom('fogo', 1)); t.p(14, 1, tom('fogo', 2)); t.p(15, 2, tom('fogo', 1)); t.p(14, 2, tom('fogo', 0));
  t.r(3, 8, 1, 3, tom('calca', 0));
} });

// Itens do mundo: torre de pedra com a bandeira (o que se coloca no mapa)
const mundo = () => sprite(S, S, (t) => {
  t.r(3, 7, 10, 8, base('pedra'));                                  // torre
  for (let x = 3; x < 13; x += 4) t.r(x, 5, 3, 3, base('pedra'));   // ameias
}, { depois: (t) => {
  t.r(3, 7, 10, 1, tom('pedra', 0)); t.r(3, 14, 10, 1, tom('pedra', 3));
  for (let x = 3; x < 13; x += 4) { t.r(x, 5, 3, 1, tom('pedra', 0)); t.r(x + 2, 6, 1, 2, tom('pedra', 2)); }
  t.r(3, 10, 10, 1, tom('pedra', 2)); t.r(7, 11, 1, 3, tom('pedra', 2)); t.r(5, 8, 1, 2, tom('pedra', 2)); t.r(10, 8, 1, 2, tom('pedra', 2));
  t.r(6, 11, 4, 4, TINTA); t.r(7, 11, 2, 1, tom('pedra', 3));                                           // porta
  t.r(7, 0, 1, 5, tom('madeira', 1)); t.poli([[8, 0], [14, 1.5], [8, 3.5]], base('vermelho'));         // mastro e bandeira
  t.r(8, 0, 5, 1, tom('vermelho', 0));
} });

export const CATEGORIAS = () => ({ todos: todos(), ferramentas: ferramentas(), armas: armas(), municao: municao(), armaduras: armaduras(), pocoes: pocoes(), explosivos: explosivos(), mundo: mundo() });

export default function () {
  return [{ nome: 'itens/categorias', quadros: CATEGORIAS(), ancora: { x: 0.5, y: 0.5 }, colunas: 8, zoomPrevia: 8 }];
}
