// =====================================================================
//  LOGO do jogo para o menu principal: "YOUR" e "MAGIC" em letras de bloco de pixel art, em dois
//  quadros separados (lado a lado na tela larga, um em cima do outro no celular).
//  Letras da fonte 5x7 do kit ampliadas 3x (traço de 3 px): preenchimento em três faixas da rampa
//  (luz em cima, sombra embaixo), filete de brilho no topo de cada traço, "espessura" de 3 px para
//  baixo na sombra funda da rampa, e contorno escuro em volta. MAGIC ganha duas estrelinhas.
//  YOUR é branco-lilás (`tecidoBranco`); MAGIC é roxo (`roxo`), a cor da magia do jogo.
// =====================================================================
import { Tela, tom, TINTA } from '../../kit/pixel.mjs';
import { escrever, larguraTexto } from '../../kit/previa.mjs';

const N = 3, ALTURA = 7 * N, FUNDO = 3, MARGEM = 2;
const MASCARA = '#ff00ff';

function palavra(texto, rampa, estrelas = []) {
  const w = larguraTexto(texto, N) + MARGEM * 2, h = ALTURA + FUNDO + MARGEM * 2;
  const letras = escrever(new Tela(w, h), texto, MARGEM, MARGEM, MASCARA, N);
  const cheio = (x, y) => letras.cheio(x, y);
  const t = new Tela(w, h);
  // espessura para baixo e contorno
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    if (cheio(x, y)) continue;
    const embaixo = [1, 2, 3].some((d) => cheio(x, y - d));
    if (embaixo) t.p(x, y, tom(rampa, 3));
  }
  const ocupado = (x, y) => cheio(x, y) || t.cheio(x, y);
  const borda = new Tela(w, h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    if (ocupado(x, y)) continue;
    let perto = false;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (ocupado(x + dx, y + dy)) perto = true;
    if (perto) borda.p(x, y, TINTA);
  }
  t.colar(borda);
  // preenchimento em faixas, com brilho no topo de cada traço
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    if (!cheio(x, y)) continue;
    const linha = y - MARGEM;
    const cor = !cheio(x, y - 1) ? '#ffffff' : linha < ALTURA * 0.4 ? tom(rampa, 0) : linha < ALTURA * 0.75 ? tom(rampa, 1) : tom(rampa, 2);
    t.p(x, y, cor);
  }
  for (const [x, y] of estrelas) { t.r(x - 2, y, 5, 1, '#ffffff'); t.r(x, y - 2, 1, 5, '#ffffff'); t.p(x, y, tom('amarelo', 0)); }
  return t;
}

export default function () {
  const quadros = { your: palavra('YOUR', 'tecidoBranco'), magic: palavra('MAGIC', 'roxo', [[3, 3], [86, 20]]) };
  return [{ nome: 'hud/logo', quadros, animacoes: {}, ancora: { x: 0, y: 0 }, colunas: 1, zoomPrevia: 6 }];
}
