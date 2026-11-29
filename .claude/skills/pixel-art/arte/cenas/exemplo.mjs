// =====================================================================
//  CENA DE EXEMPLO (só prévia, não vai pro jogo): monta um pedaço de caverna com os tiles,
//  os dois times, itens e bandeira, pra conferir se tudo combina junto.
//  Escolhe o tile com a mesma regra do jogo (app/lib/tile-art.ts).
// =====================================================================
import { Tela } from '../../kit/pixel.mjs';
import { TILES } from '../tiles/caverna.mjs';
import { ITENS } from '../itens/itens.mjs';
import { quadrosDe, LOOK } from '../personagens/aventureiro.mjs';
import base from '../construcoes/base-do-time.mjs';

const MAPA = [
  'RRRRRRRRRRRRRRRRRR',
  'R####R...........R',
  'R#..#R...........R',
  'R#...........##..R',
  'R#...........##..R',
  'R#..##.......##..R',
  'R#..##...........R',
  'R#...............R',
  'R######...########',
  'RRRRRRR...RRRRRRRR',
];
const W = MAPA[0].length, H = MAPA.length, S = 16;
const em = (x, y) => (MAPA[y] && MAPA[y][x]) || 'R';
const solido = (c) => c === '#' || c === 'R';

export default function () {
  const T = TILES(), I = ITENS();
  const tela = new Tela(W * S, H * S);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const c = em(x, y), baixo = !solido(em(x, y + 1)), cima = !solido(em(x, y - 1));
    let nome;
    if (c === '.') nome = solido(em(x, y - 1)) ? 'chao-sombra' : `chao-${(x * 7 + y * 13) % 4}`;
    else if (c === 'R') nome = baixo ? 'rocha-frente' : 'rocha';
    else nome = `parede${cima ? '-borda' : ''}${baixo ? '-frente' : ''}`;
    tela.colar(T[nome], x * S, y * S);
  }
  const por = (q, tx, ty, ax = 0.5, ay = 1) => tela.colar(q, Math.round(tx * S + S / 2 - q.w * ax), Math.round(ty * S + S - q.h * (ay === 1 ? 1 : ay)));
  // enfeites
  por(T['deco-cristal'], 15, 1); por(T['deco-cogumelo'], 3, 2); por(T['deco-ossos'], 9, 6); por(T['deco-pedras'], 7, 2); por(T['deco-cristal'], 16, 6);
  // base do time vermelho (muro, portão, bandeira) e itens
  const bv = base()[0].quadros, ba = base()[1].quadros;
  tela.colar(bv.muro, 6 * S, 3 * S); tela.colar(bv.portao, 7 * S, 3 * S); tela.colar(bv['muro-rachado'], 8 * S, 3 * S);
  por(bv['bandeira-1'], 7, 1, 0.3);
  tela.colar(ba.muro, 15 * S, 3 * S); por(ba['bandeira-2'], 16, 2, 0.3);
  por(I.bau, 2, 2, 0.5, 1); por(I['pocao-vida'], 11, 2); por(I.coracao, 12, 6); por(I.bomba, 2, 6); por(I.picareta, 9, 7);
  // jogadores
  const v = quadrosDe({ ...LOOK, time: 'vermelho' }).quadros, a = quadrosDe({ ...LOOK, time: 'azul', cabelo: 'cabeloLoiro', pele: 'peleMorena' }).quadros;
  por(v['direita-andar-0'], 6, 5); por(I.espada, 6.55, 4.6, 0.5, 0.5);
  por(a['esquerda-parado-0'], 11, 4); por(a['baixo-andar-2'], 15, 5);
  por(I.pistola, 15.5, 4.7, 0.5, 0.5);
  return [{ previa: 'cena-exemplo', tela, zoom: 4 }];
}
