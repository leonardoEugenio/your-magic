// =====================================================================
//  ARMADURAS DE PEDRA (be37): o aventureiro vestindo a armadura leve, média ou pesada.
//  Mesmos quadros e animações do aventureiro (parado e andar nas 4 direções), uma folha
//  por peso e por time: personagens/armadura-<peso>-<time>. A camada da armadura mora
//  no próprio aventureiro.mjs (LOOK.armadura), pra o volume sair no mesmo sombrear.
// =====================================================================
import { LOOK, quadrosDe } from './aventureiro.mjs';

export const PESOS = ['leve', 'media', 'pesada'];

export default function () {
  const folhas = [];
  for (const armadura of PESOS) {
    for (const time of ['vermelho', 'azul']) {
      const { quadros, animacoes } = quadrosDe({ ...LOOK, time, armadura });
      folhas.push({ nome: `personagens/armadura-${armadura}-${time}`, quadros, animacoes, ancora: { x: 0.5, y: 1 }, fps: 8, colunas: 12 });
    }
  }
  return folhas;
}
