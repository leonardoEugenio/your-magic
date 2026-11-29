// =====================================================================
//  pixel.mjs: o núcleo do kit de pixel art do Your Magic (Node puro, sem dependência).
//
//  Desenha numa tela pequena de verdade (1 pixel = 1 pixel do sprite), com cores
//  chapadas tiradas das RAMPAS da paleta. Depois o `sombrear()` faz sozinho o volume
//  (luz em cima/esquerda, sombra embaixo/direita, pontilhado de 16-bit) e o contorno
//  escuro por fora. Sai PNG + JSON no formato de spritesheet do PixiJS.
//
//    const t = new Tela(16, 24);
//    t.r(4, 12, 8, 6, base('vermelho'));   // retângulo com a cor-base da rampa (vai ser sombreado)
//    t.e(8, 6, 6, 5, base('cabeloCastanho'));
//    t.p(5, 8, OLHO);                      // cor fora das rampas: fica chapada, do jeito que foi pintada
//    sombrear(t);                          // volume + contorno
// =====================================================================
import zlib from 'node:zlib';
import fs from 'node:fs';
import path from 'node:path';

// ---------------------------------------------------------------------
//  PALETA: rampas de 4 tons [luz, BASE, sombra, sombra funda].
//  A sombra puxa pro roxo/azul e a luz pro amarelo (hue shift), por isso fica bonito.
//  Pinte com a BASE (índice 1) pra o sombrear() fazer o volume sozinho;
//  pinte com os outros tons quando quiser controlar o detalhe na mão.
// ---------------------------------------------------------------------
export const PALETA = {
  // gente
  pele: ['#ffdcb4', '#f2ac7c', '#c8744f', '#8a4636'],
  peleMorena: ['#e0a070', '#b36c45', '#7f4432', '#4f2626'],
  peleNegra: ['#a86e4c', '#7a4a32', '#55302a', '#341c22'],
  cabeloCastanho: ['#9a6644', '#64402a', '#422822', '#2a1820'],
  cabeloLoiro: ['#fff2a8', '#f2c64c', '#c4882c', '#8a5226'],
  cabeloPreto: ['#56506e', '#332e48', '#221e34', '#141024'],
  cabeloRuivo: ['#ff9a5c', '#d8562c', '#9c3426', '#621e22'],
  cabeloBranco: ['#ffffff', '#d8d4e8', '#a49cc0', '#6e6690'],
  // times e cores fortes
  vermelho: ['#ff8c74', '#e0453a', '#a82a36', '#6a1a34'],
  azul: ['#8cd4ff', '#3a8fe0', '#2a5cb4', '#1c3478'],
  verde: ['#c0f28c', '#5fc04a', '#2f8a4a', '#1c5440'],
  roxo: ['#dcacff', '#9a5ce0', '#6a38b0', '#3e2478'],
  amarelo: ['#fff6b4', '#ffd23e', '#e08a1c', '#a04e1c'],
  laranja: ['#ffc07a', '#f2802c', '#b8501e', '#76301c'],
  rosa: ['#ffc8e0', '#f27aa8', '#b8467a', '#762a5a'],
  // roupa e material
  calca: ['#7474a8', '#4a4a78', '#30304e', '#1c1c34'],
  couro: ['#b47c52', '#7c4e32', '#563220', '#361c18'],
  madeira: ['#d89e5e', '#a46c3a', '#724628', '#482a1e'],
  metal: ['#f4f8ff', '#b8c4d8', '#7c88a8', '#4a5070'],
  ouro: ['#fff2a4', '#f2c24a', '#c0802a', '#7a4a1c'],
  tecidoBranco: ['#ffffff', '#e4e0f0', '#b0a8cc', '#767096'],
  // mundo (casa com a caverna roxa do jogo)
  pedra: ['#ab8fce', '#7a5c9c', '#4a3563', '#33243f'],
  rocha: ['#3d2e4d', '#2a1f36', '#1f1729', '#170f1f'],
  chao: ['#46335d', '#3b2a4f', '#322342', '#22172d'],
  musgo: ['#9ce07a', '#4fa05a', '#2f6a4a', '#1e4238'],
  agua: ['#c8faff', '#5ad8f0', '#2a9ccc', '#1c5c8c'],
  fogo: ['#fff6c0', '#ffc43a', '#f2702c', '#b0322a'],
  cristal: ['#ffd4ff', '#ff6ad8', '#b43aac', '#6a1e72'],
  magia: ['#e8fcff', '#7ae8ff', '#3a9cf2', '#3a4ab8'],
  osso: ['#fffbe8', '#e8dcb8', '#b8a684', '#7c6c5a'],
};
export const TINTA = '#140e1c';          // contorno e olho
export const BRILHO = '#ffffff';
export const SOMBRA_CHAO = 'rgba(10,4,20,0.45)';

export const base = (k) => PALETA[k][1];
export const tom = (k, i) => PALETA[k][i];

const COR = new Map();
export function cor(c) {
  if (Array.isArray(c)) return c.length === 4 ? c : [...c, 255];
  if (COR.has(c)) return COR.get(c);
  let v = null, m;
  if ((m = c.match(/^#([0-9a-f]{6})([0-9a-f]{2})?$/i))) v = [0, 2, 4].map((i) => parseInt(m[1].slice(i, i + 2), 16)).concat(m[2] ? parseInt(m[2], 16) : 255);
  else if ((m = c.match(/^#([0-9a-f]{3})$/i))) v = [...m[1]].map((h) => parseInt(h + h, 16)).concat(255);
  else if ((m = c.match(/^rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)\s*(?:,\s*([\d.]+)\s*)?\)$/i))) v = [+m[1], +m[2], +m[3], Math.round((m[4] == null ? 1 : +m[4]) * 255)];
  if (!v) throw new Error(`cor que o kit não entende: ${c}`);
  COR.set(c, v);
  return v;
}
export const hex = ([r, g, b]) => '#' + [r, g, b].map((v) => Math.round(v).toString(16).padStart(2, '0')).join('');
export const misturar = (a, b, k) => hex(cor(a).slice(0, 3).map((v, i) => v + (cor(b)[i] - v) * k));

// número pseudo-aleatório fixo por semente: a arte sai sempre igual
export function sorte(semente = 1) {
  let a = semente >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
export const BAYER4 = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]];

// ---------------------------------------------------------------------
//  TELA
// ---------------------------------------------------------------------
export class Tela {
  constructor(w, h) { this.w = w; this.h = h; this.d = new Uint8ClampedArray(w * h * 4); }
  dentro(x, y) { return x >= 0 && y >= 0 && x < this.w && y < this.h; }
  ler(x, y) { if (!this.dentro(x, y)) return [0, 0, 0, 0]; const i = (y * this.w + x) * 4; return [this.d[i], this.d[i + 1], this.d[i + 2], this.d[i + 3]]; }
  cheio(x, y) { return this.dentro(x, y) && this.d[(y * this.w + x) * 4 + 3] >= 128; }
  // um pixel (cor com transparência é misturada por cima)
  p(x, y, c) {
    x = Math.round(x); y = Math.round(y);
    if (!this.dentro(x, y)) return this;
    const [r, g, b, a] = cor(c), i = (y * this.w + x) * 4, d = this.d;
    if (a >= 255 || d[i + 3] === 0) { d[i] = r; d[i + 1] = g; d[i + 2] = b; d[i + 3] = a; return this; }
    const k = a / 255, ao = d[i + 3] / 255, an = k + ao * (1 - k);
    for (let j = 0; j < 3; j++) d[i + j] = ([r, g, b][j] * k + d[i + j] * ao * (1 - k)) / an;
    d[i + 3] = an * 255;
    return this;
  }
  apagar(x, y, w = 1, h = 1) { for (let yy = y; yy < y + h; yy++) for (let xx = x; xx < x + w; xx++) if (this.dentro(xx, yy)) this.d.fill(0, (yy * this.w + xx) * 4, (yy * this.w + xx) * 4 + 4); return this; }
  // retângulo
  r(x, y, w, h, c) { for (let yy = y; yy < y + h; yy++) for (let xx = x; xx < x + w; xx++) this.p(xx, yy, c); return this; }
  // elipse de centro (cx, cy) e raios rx, ry (aceita meio pixel: 7.5 centraliza em 16)
  e(cx, cy, rx, ry, c) {
    for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
      const dx = (x + 0.5 - cx) / rx, dy = (y + 0.5 - cy) / ry;
      if (dx * dx + dy * dy <= 1) this.p(x, y, c);
    }
    return this;
  }
  // linha de 1 pixel (Bresenham)
  linha(x0, y0, x1, y1, c) {
    x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
    const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
    let err = dx + dy;
    for (;;) { this.p(x0, y0, c); if (x0 === x1 && y0 === y1) break; const e2 = 2 * err; if (e2 >= dy) { err += dy; x0 += sx; } if (e2 <= dx) { err += dx; y0 += sy; } }
    return this;
  }
  // polígono cheio (pontos [[x,y], ...], teste no centro do pixel)
  poli(P, c) {
    const ys = P.map((q) => q[1]);
    for (let y = Math.floor(Math.min(...ys)); y <= Math.ceil(Math.max(...ys)); y++) for (let x = Math.floor(Math.min(...P.map((q) => q[0]))); x <= Math.ceil(Math.max(...P.map((q) => q[0]))); x++) {
      const px = x + 0.5, py = y + 0.5; let ins = false;
      for (let i = 0, j = P.length - 1; i < P.length; j = i++) {
        const [xi, yi] = P[i], [xj, yj] = P[j];
        if ((yi > py) !== (yj > py) && px < ((xj - xi) * (py - yi)) / (yj - yi) + xi) ins = !ins;
      }
      if (ins) this.p(x, y, c);
    }
    return this;
  }
  // cola outra tela em (x, y)
  colar(src, x = 0, y = 0, { espelhar = false } = {}) {
    for (let yy = 0; yy < src.h; yy++) for (let xx = 0; xx < src.w; xx++) {
      const v = src.ler(espelhar ? src.w - 1 - xx : xx, yy);
      if (v[3]) this.p(x + xx, y + yy, v);
    }
    return this;
  }
  copia() { const t = new Tela(this.w, this.h); t.d.set(this.d); return t; }
  espelhada() { return new Tela(this.w, this.h).colar(this, 0, 0, { espelhar: true }); }
  // troca uma cor por outra (ex.: a cor do time)
  trocar(de, para) {
    const a = cor(de), b = cor(para);
    for (let i = 0; i < this.d.length; i += 4) if (this.d[i] === a[0] && this.d[i + 1] === a[1] && this.d[i + 2] === a[2] && this.d[i + 3]) { this.d[i] = b[0]; this.d[i + 1] = b[1]; this.d[i + 2] = b[2]; }
    return this;
  }
  // troca uma rampa inteira por outra (os 4 tons)
  trocarRampa(de, para) { PALETA[de].forEach((c, i) => this.trocar(c, PALETA[para][i])); return this; }
  // amplia sem suavizar (só pra prévia)
  ampliada(n) {
    const t = new Tela(this.w * n, this.h * n);
    for (let y = 0; y < t.h; y++) for (let x = 0; x < t.w; x++) { const i = (y * t.w + x) * 4, j = (Math.floor(y / n) * this.w + Math.floor(x / n)) * 4; t.d.set(this.d.subarray(j, j + 4), i); }
    return t;
  }
}

// ---------------------------------------------------------------------
//  SOMBREAR: volume de 16-bit + contorno seletivo
//  - cada pixel pintado com a BASE de uma rampa vira luz/base/sombra conforme a borda do material
//  - cor que não é base de rampa (olho, brilho, tom pintado à mão) fica como está
//  - por fora, contorno de 1 pixel na cor da sombra funda do material, puxada pra tinta
//  opções: contorno (true), luz ('cima-esq' | 'cima'), pontilhado (true), suave (false: só a faixa de sombra)
// ---------------------------------------------------------------------
const BASE_DE = new Map();
function reindexar() { BASE_DE.clear(); for (const k in PALETA) BASE_DE.set(PALETA[k][1].toLowerCase(), k); }
reindexar();
export function novaRampa(nome, tons) { PALETA[nome] = tons; reindexar(); }

//  regra do volume (pensando em luz vinda de cima, como em jogo visto de cima):
//    borda de baixo com o vazio  -> sombra        borda de cima com o vazio -> luz
//    embaixo de OUTRO material   -> sombra de contato (rosto sob o cabelo, pescoço sob a cabeça)
//    borda da direita com o vazio -> sombra (luz 'cima-esq'; a da esquerda ganha luz)
//    luz 'cima': os dois lados escurecem igual (bom pra boneco de frente, simétrico)
//    pontilhado: meia-sombra xadrez a 2 pixels da borda (bom em peça grande; em boneco pequeno, deixe false)
export function sombrear(t, { contorno = true, luz = 'cima-esq', pontilhado = false, suave = false, oclusao = true, tintaContorno = TINTA } = {}) {
  const { w, h } = t, src = t.copia();
  const mat = (x, y) => {
    if (!src.cheio(x, y)) return null;
    const k = BASE_DE.get(hex(src.ler(x, y)));
    return k || '*';
  };
  const M = []; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) M.push(mat(x, y));
  const m = (x, y) => (x < 0 || y < 0 || x >= w || y >= h ? null : M[y * w + x]);
  const esq = luz === 'cima-esq';
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const k = m(x, y);
    if (k === null) {
      if (!contorno) continue;
      let viz = null;
      for (const [dx, dy] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) { const n = m(x + dx, y + dy); if (n && n !== '*') { viz = n; break; } if (n === '*' && !viz) viz = '*'; }
      if (viz) t.p(x, y, viz === '*' ? tintaContorno : misturar(PALETA[viz][3], tintaContorno, 0.55));
      continue;
    }
    if (k === '*') continue;
    const vazio = (xx, yy) => m(xx, yy) === null;
    const em = (xx, yy) => { const n = m(xx, yy); return n === k || n === '*'; };
    const outro = (xx, yy) => { const n = m(xx, yy); return n !== null && n !== k && n !== '*'; };
    let i = 1;
    if (vazio(x, y + 1)) i = 2;
    else if (!suave && vazio(x, y - 1)) i = 0;
    else if (oclusao && outro(x, y - 1)) i = 2;
    else if (vazio(x + 1, y) || (!esq && vazio(x - 1, y))) i = 2;
    else if (!suave && esq && vazio(x - 1, y)) i = 0;
    else if (pontilhado && (!em(x, y + 2) || !em(x + 2, y)) && (x + y) % 2) i = 2;
    else if (pontilhado && !suave && !em(x, y - 2) && (x + y) % 2) i = 0;
    t.p(x, y, PALETA[k][i]);
  }
  return t;
}

// sombra oval no chão, só onde a tela está vazia (vai depois do sombrear)
export function sombraChao(t, cx, cy, rx, ry, c = SOMBRA_CHAO) {
  for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
    const dx = (x + 0.5 - cx) / rx, dy = (y + 0.5 - cy) / ry;
    if (dx * dx + dy * dy <= 1 && !t.cheio(x, y)) t.p(x, y, c);
  }
  return t;
}

// atalho: cria a tela, desenha, sombreia
export function sprite(w, h, desenho, opcoes = {}) {
  const t = new Tela(w, h);
  desenho(t);
  if (opcoes.sombrear !== false) sombrear(t, opcoes);
  if (opcoes.depois) opcoes.depois(t);
  return t;
}

// ---------------------------------------------------------------------
//  PNG (sem dependência: zlib do Node)
// ---------------------------------------------------------------------
const CRC = (() => { const tb = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; tb[n] = c >>> 0; } return tb; })();
function crc32(buf) { let c = 0xffffffff; for (const b of buf) c = CRC[(c ^ b) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; }
function bloco(tipo, dados) {
  const len = Buffer.alloc(4); len.writeUInt32BE(dados.length);
  const td = Buffer.concat([Buffer.from(tipo, 'ascii'), dados]);
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(td));
  return Buffer.concat([len, td, crc]);
}
export function png(t) {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(t.w, 0); ihdr.writeUInt32BE(t.h, 4); ihdr[8] = 8; ihdr[9] = 6;
  const raw = Buffer.alloc((t.w * 4 + 1) * t.h);
  for (let y = 0; y < t.h; y++) { raw[y * (t.w * 4 + 1)] = 0; Buffer.from(t.d.buffer, y * t.w * 4, t.w * 4).copy(raw, y * (t.w * 4 + 1) + 1); }
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), bloco('IHDR', ihdr), bloco('IDAT', zlib.deflateSync(raw, { level: 9 })), bloco('IEND', Buffer.alloc(0))]);
}
export function salvarPng(t, arquivo) { fs.mkdirSync(path.dirname(arquivo), { recursive: true }); fs.writeFileSync(arquivo, png(t)); return arquivo; }

// ---------------------------------------------------------------------
//  FOLHA (spritesheet) no formato do PixiJS: PNG + JSON com frames, âncora e animações
//    quadros: { 'baixo-andar-0': Tela, ... }   animacoes: { 'baixo-andar': ['baixo-andar-0', ...] }
//    ancora: { x: 0.5, y: 1 } (pés no chão) ou por quadro em ancoras[nome]
// ---------------------------------------------------------------------
export function folha(quadros, { animacoes = {}, ancora = { x: 0.5, y: 0.5 }, ancoras = {}, colunas = 8, folga = 1, arquivoPng = 'folha.png' } = {}) {
  const nomes = Object.keys(quadros);
  const cw = Math.max(...nomes.map((n) => quadros[n].w)), ch = Math.max(...nomes.map((n) => quadros[n].h));
  const cols = Math.min(colunas, nomes.length), lins = Math.ceil(nomes.length / cols);
  const img = new Tela(cols * (cw + folga) - folga, lins * (ch + folga) - folga);
  const frames = {};
  nomes.forEach((n, i) => {
    const q = quadros[n], x = (i % cols) * (cw + folga), y = Math.floor(i / cols) * (ch + folga);
    img.colar(q, x, y);
    frames[n] = { frame: { x, y, w: q.w, h: q.h }, rotated: false, trimmed: false, spriteSourceSize: { x: 0, y: 0, w: q.w, h: q.h }, sourceSize: { w: q.w, h: q.h }, anchor: ancoras[n] || ancora };
  });
  const json = { frames, animations: animacoes, meta: { app: 'your-magic pixel-art', image: path.basename(arquivoPng), format: 'RGBA8888', size: { w: img.w, h: img.h }, scale: '1' } };
  return { img, json };
}
