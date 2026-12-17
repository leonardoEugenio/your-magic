// =====================================================================
//  CENA DA ÁREA DE EXTRAÇÃO (só prévia): ferro-velho 10 x 10 de chão, a mineradora ligada no meio e
//  o círculo do evento em cima, no tamanho do jogo (raio de 4 células), pra conferir se lê bem no chão roxo.
// =====================================================================
import { Tela } from '../../kit/pixel.mjs';
import { TILES } from '../tiles/caverna.mjs';
import mineradora from '../construcoes/mineradora.mjs';
import area from '../efeitos/area-extracao.mjs';

export default function () {
  const T = TILES(), S = 16, N = 10;
  const maquina = mineradora()[0].quadros['on-0'];
  const quadros = area()[0].quadros;
  return [0, 2].map((q) => {
    const tela = new Tela(N * S, N * S);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) tela.colar(T[`chao-${(x * 7 + y * 13) % 4}`], x * S, y * S);
    const anel = quadros[`area-extracao-${q}`];
    tela.colar(anel, 5 * S - anel.w / 2, 5 * S - anel.h / 2);
    tela.colar(maquina, 4 * S, 4 * S);
    return { previa: `cena-area-extracao-${q}`, tela, zoom: 4 };
  });
}
