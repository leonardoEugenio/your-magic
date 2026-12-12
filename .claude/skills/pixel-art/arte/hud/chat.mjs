// =====================================================================
//  CHAT (be60): simples, na mesma pedra roxa e dourado do resto da interface.
//  hud/chat
//  - painel / campo (16 x 16): molduras fatiadas em 9 na tela (cantos de 4 px; o meio é liso e estica).
//    O painel (mensagens) é escuro e um pouco transparente; o campo tem a borda dourada.
//  - todos (12 x 12): o balão de fala.
//  - equipe-vermelho / equipe-azul (12 x 12): o escudo na cor do time.
// =====================================================================
import { Tela, sprite, base, tom, TINTA } from '../../kit/pixel.mjs';

function moldura(borda, luz, miolo) {
  const t = new Tela(16, 16);
  // Contorno com o canto cortado, filete da borda (claro em cima) e o miolo.
  t.r(1, 0, 14, 16, TINTA); t.r(0, 1, 16, 14, TINTA);
  t.r(2, 1, 12, 14, borda); t.r(1, 2, 14, 12, borda);
  t.r(2, 1, 12, 1, luz); t.r(1, 2, 1, 11, luz);
  t.r(2, 2, 12, 12, miolo);
  return t;
}

const balao = () => sprite(12, 12, (t) => {
  t.r(2, 2, 8, 6, base('osso'));
  t.r(1, 3, 10, 4, base('osso'));
  t.r(3, 8, 2, 2, base('osso'));                            // o rabo
}, { luz: 'cima-esq', depois: (t) => { for (const x of [3, 5, 7]) t.p(x, 5, TINTA); } });

const escudo = (time) => sprite(12, 12, (t) => {
  t.poli([[1, 1], [11, 1], [11, 6], [6, 11], [1, 6]], base(time));
}, { luz: 'cima-esq', depois: (t) => { t.r(5, 3, 2, 5, tom('ouro', 0)); t.r(3, 4, 6, 2, tom('ouro', 0)); } });

export default function () {
  const quadros = {
    painel: moldura(base('pedra'), tom('pedra', 0), 'rgba(20,14,28,0.82)'),
    campo: moldura(tom('ouro', 2), tom('ouro', 0), tom('rocha', 3)),
    todos: balao(),
    'equipe-vermelho': escudo('vermelho'),
    'equipe-azul': escudo('azul'),
  };
  return [{ nome: 'hud/chat', quadros, colunas: 5, zoomPrevia: 10 }];
}
