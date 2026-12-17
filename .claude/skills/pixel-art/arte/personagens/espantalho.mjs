// =====================================================================
//  ESPANTALHO: o boneco de teste (be47), 16 x 24 como o aventureiro. Âncora nos pés (x 0.5, y 1).
//  Estaca de madeira, camisa velha remendada, palha saindo das mangas e da barra, cabeça de saco
//  com olhos e boca costurados e chapéu de palha.
//  Quadros: `espantalho` (parado) e `espantalho-balanca-esq` / `-dir` (atingido: o corpo tomba
//  1 pixel para o lado; a estaca fica presa no chão). Animação `espantalho-atingido`: esq, dir, parado.
// =====================================================================
import { sprite, sombraChao, base, tom, TINTA, novaRampa } from '../../kit/pixel.mjs';

// Palha (quente, mais amarela que a madeira) e saco de estopa (bege quente).
novaRampa('palha', ['#fff0a0', '#e8c25a', '#b88a34', '#7a5626']);
novaRampa('estopa', ['#f4dcae', '#cfa874', '#94704a', '#5e4432']);
const CAMISA = 'verde';
const REMENDO = 'vermelho';

function espantalho(inclina) {
  return sprite(16, 24, (t) => {
    const i = inclina;          // corpo e braços
    const c = inclina * 2;      // a cabeça e o chapéu tombam mais (2 px)
    // estaca (presa ao chão)
    t.r(7, 16, 2, 6, base('madeira'));
    // palha saindo da barra da camisa
    t.r(5 + i, 18, 1, 2, base('palha')); t.r(7 + i, 18, 1, 1, base('palha')); t.r(9 + i, 18, 1, 2, base('palha')); t.r(10 + i, 18, 1, 1, base('palha'));
    // braços abertos (a travessa por dentro das mangas) e palha nas pontas
    t.r(2 + i, 12, 12, 2, base(CAMISA));
    t.r(1 + i, 12, 1, 3, base('palha')); t.p(0 + i, 13, base('palha'));
    t.r(14 + i, 12, 1, 3, base('palha')); t.p(15 + i, 13, base('palha'));
    // camisa velha com remendo e botões
    t.r(4 + i, 12, 8, 6, base(CAMISA));
    t.r(8 + i, 14, 2, 2, base(REMENDO)); t.p(8 + i, 14, tom(REMENDO, 0));
    t.p(6 + i, 13, tom('madeira', 3)); t.p(6 + i, 15, tom('madeira', 3));
    // corda amarrando a cintura
    t.r(4 + i, 16, 8, 1, base('couro'));
    // cabeça de saco
    t.e(8 + c, 8, 4, 3.6, base('estopa'));
    // olhos e boca costurados (fora das rampas: não sombreiam)
    const x = 8 + c;
    t.p(x - 2, 7, TINTA); t.p(x - 1, 8, TINTA); t.p(x - 1, 7, '#3a2c50'); t.p(x - 2, 8, '#3a2c50');   // olho em X
    t.p(x + 1, 7, TINTA); t.p(x + 2, 8, TINTA); t.p(x + 2, 7, '#3a2c50'); t.p(x + 1, 8, '#3a2c50');
    t.r(x - 2, 10, 5, 1, tom('estopa', 3)); t.p(x - 1, 10, TINTA); t.p(x + 1, 10, TINTA);              // boca de pontos
    // chapéu de palha: aba larga e copa com faixa
    t.r(2 + c, 4, 12, 1, base('palha'));
    t.r(5 + c, 1, 6, 3, base('palha'));
    t.r(5 + c, 3, 6, 1, base(REMENDO));
    t.r(6 + c, 1, 2, 1, tom('palha', 0));
  }, { luz: 'cima', depois: (t) => sombraChao(t, 8, 22.4, 4.5, 1.6) });
}

export default function () {
  const quadros = {
    espantalho: espantalho(0),
    'espantalho-balanca-esq': espantalho(-1),
    'espantalho-balanca-dir': espantalho(1),
  };
  const animacoes = { 'espantalho-atingido': ['espantalho-balanca-esq', 'espantalho-balanca-dir', 'espantalho'] };
  return [{ nome: 'personagens/espantalho', quadros, animacoes, ancora: { x: 0.5, y: 1 }, fps: 12, colunas: 3 }];
}
