// =====================================================================
//  TORRETA AUTOMÁTICA 1 x 1 tile (16 x 16), em duas peças para a tela girar só o cano:
//    construcoes/torreta-<time>   a BASE: plataforma de aço com parafusos, caixa de munição e a faixa na cor do time.
//    construcoes/torreta-cano     o CANO, apontando para a DIREITA (ângulo 0). O quadro é 16 x 16 e o pivô de giro
//                                 é o centro (âncora 0.5, 0.5), o mesmo centro da base: a tela põe o cano no centro
//                                 do tile e gira pelo ângulo do servidor.
// =====================================================================
import { sprite, base, tom, TINTA } from '../../kit/pixel.mjs';

const S = 16;

function baseTorreta(time) {
  return sprite(S, S, (t) => {
    t.r(1, 2, 14, 13, base('metal'));                       // plataforma
    t.r(1, 2, 14, 2, tom('metal', 0));                       // luz no alto
    t.r(1, 12, 14, 3, tom('metal', 2));                      // frente na sombra
    t.r(2, 5, 12, 2, base(time));                            // faixa do time, lida de longe
    t.r(2, 11, 4, 3, base('couro'));                         // caixa de munição
    t.e(8, 8.5, 4, 4, tom('calca', 1));                      // torre redonda onde o cano encaixa
  }, {
    tintaContorno: '#10161d',
    depois: (t) => {
      for (const [x, y] of [[2, 3], [13, 3], [13, 13]]) t.p(x, y, tom('metal', 3));   // parafusos
      t.r(2, 11, 4, 1, tom('couro', 0));
      t.r(7, 7, 2, 2, tom('metal', 1));                      // eixo do cano
    },
  });
}

// O cano parte do centro (8, 8) para a direita: cabeça da arma, cano e a luva da boca.
function cano() {
  return sprite(S, S, (t) => {
    t.r(5, 6, 5, 4, base('calca'));                          // cabeça da arma
    t.r(10, 7, 5, 2, base('metal'));                         // cano
    t.r(13, 6, 2, 4, base('metal'));                         // luva da boca
  }, {
    tintaContorno: '#10161d',
    depois: (t) => {
      t.r(10, 7, 5, 1, tom('metal', 0));
      t.r(5, 6, 5, 1, tom('calca', 0));
      t.r(7, 7, 2, 2, tom('metal', 1));                      // eixo, sobre o pivô
      t.p(15, 7, TINTA); t.p(15, 8, TINTA);                  // boca escura
    },
  });
}

export default function () {
  const folhas = ['vermelho', 'azul'].map((time) => ({
    nome: `construcoes/torreta-${time}`,
    quadros: { torreta: baseTorreta(time) },
    ancora: { x: 0, y: 0 },
    colunas: 1,
    zoomPrevia: 10,
  }));
  folhas.push({ nome: 'construcoes/torreta-cano', quadros: { cano: cano() }, ancora: { x: 0.5, y: 0.5 }, colunas: 1, zoomPrevia: 10 });
  return folhas;
}
