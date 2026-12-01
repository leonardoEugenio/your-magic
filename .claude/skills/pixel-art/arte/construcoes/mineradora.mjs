// =====================================================================
//  MINERADORA 2 x 2 tiles (32 x 32), âncora no canto de cima. Máquina de aço com duas chaminés, painel,
//  broca dourada, caçamba de minério e o ENCAIXE DA BATERIA embaixo no meio (onde o jogador coloca a bateria).
//    off          desligada, encaixe vazio
//    on-0..3      ligada: bateria verde acesa no encaixe, broca girando, luzes piscando, fumaça, trepidação
// =====================================================================
import { sprite, Tela, base, tom, TINTA } from '../../kit/pixel.mjs';

const S = 32;

function mineradora(ligada, f = 0) {
  const v = ligada && f % 2 ? 1 : 0;                       // trepidação: o corpo sobe 1 px nos quadros ímpares
  return sprite(S, S, (t) => {
    // chaminés atrás
    t.r(5, 1 + v, 5, 9, base('calca')); t.r(5, 1 + v, 5, 2, tom('calca', 3));
    t.r(22, 2 + v, 5, 8, base('calca')); t.r(22, 2 + v, 5, 2, tom('calca', 3));
    // corpo: tampa clara em cima, frente mais escura embaixo
    t.r(2, 8 + v, 28, 11, base('metal'));
    t.r(2, 8 + v, 28, 2, tom('metal', 0));
    t.r(2, 19 + v, 28, 8, tom('metal', 2));
    t.r(2, 19 + v, 28, 1, tom('metal', 0));
    // painel de controle
    t.r(19, 11 + v, 9, 5, base('rocha'));
    // caçamba de minério (direita, na frente)
    t.r(23, 20 + v, 6, 6, base('couro')); t.r(23, 20 + v, 6, 1, tom('couro', 0));
    // broca dourada (esquerda, na frente): cone com espiral que gira
    t.poli([[4, 20 + v], [14, 20 + v], [9, 31]], base('ouro'));
    // encaixe da bateria (meio, embaixo)
    t.r(14, 22 + v, 8, 8, base('rocha'));
  }, {
    pontilhado: true,
    tintaContorno: '#10161d',
    depois: (t) => {
      // espiral da broca (4 posições)
      for (let i = 0; i < 4; i++) { const y = 21 + v + ((i * 2 + (ligada ? f * 2 : 0)) % 8); const w = Math.max(1, 8 - Math.floor((y - 20) * 0.7)); t.r(9 - Math.floor(w / 2), y, w, 1, tom('ouro', 3)); }
      // luzes do painel: piscam quando ligada
      const piscar = (n) => (ligada ? (f + n) % 2 === 0 : false);
      t.r(20, 12 + v, 2, 2, piscar(0) ? tom('verde', 0) : tom('verde', 3));
      t.r(23, 12 + v, 2, 2, piscar(1) ? tom('amarelo', 0) : tom('amarelo', 3));
      t.r(26, 12 + v, 1, 2, ligada ? tom('vermelho', 0) : tom('vermelho', 3));
      // faixas de aviso (amarelo e preto) embaixo
      for (let x = 2; x < 13; x++) t.p(x, 27 + v, (x + 1) % 4 < 2 ? '#ffd23e' : '#140e1c');
      for (let x = 23; x < 30; x++) t.p(x, 27 + v, (x + 1) % 4 < 2 ? '#ffd23e' : '#140e1c');
      // encaixe: contatos dourados e, ligada, a bateria verde acesa
      t.r(15, 29 + v, 2, 1, tom('ouro', 1)); t.r(19, 29 + v, 2, 1, tom('ouro', 1));
      if (ligada) {
        t.r(15, 23 + v, 6, 6, tom('verde', 1)); t.r(15, 23 + v, 6, 1, tom('verde', 0)); t.r(15, 28 + v, 6, 1, tom('verde', 3));
        t.r(17, 25 + v, 2, 2, '#fff6b4');                                   // raio da carga
        if (f % 2) t.r(14, 22 + v, 8, 1, 'rgba(255,246,180,0.7)');
        // fumaça subindo das chaminés (muda a cada quadro)
        const sobe = (f * 2) % 8;
        for (const cx of [7, 24]) { t.e(cx, 1 - Math.floor(sobe / 4) + 1, 2, 1.4, 'rgba(120,120,140,0.55)'); t.p(cx + 1, 0, 'rgba(150,150,170,0.45)'); }
      }
    },
  });
}

export default function () {
  const quadros = { off: mineradora(false) };
  for (let f = 0; f < 4; f++) quadros[`on-${f}`] = mineradora(true, f);
  return [{ nome: 'construcoes/mineradora', quadros, ancora: { x: 0, y: 0 }, animacoes: { on: [0, 1, 2, 3].map((f) => `on-${f}`) }, fps: 6, colunas: 5, zoomPrevia: 6 }];
}
export { Tela };
