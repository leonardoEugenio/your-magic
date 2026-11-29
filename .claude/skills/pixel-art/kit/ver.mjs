// =====================================================================
//  ver.mjs: amplia alguns quadros bem grande, num fundo da cor do chão, pra conferir pixel por pixel.
//  node .claude/skills/pixel-art/kit/ver.mjs <arquivo de arte> <quadro1,quadro2,...> [zoom=16] [saida.png]
//  ex.: node .claude/skills/pixel-art/kit/ver.mjs arte/personagens/aventureiro.mjs baixo-parado-0,direita-andar-0
//  (o caminho da arte pode ser relativo à pasta da skill). Sai em previa/ver.png se não disser a saída.
// =====================================================================
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { salvarPng } from './pixel.mjs';
import { prancha } from './previa.mjs';

const SKILL = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const [arqIn, lista = '', z = '16', out = path.join(SKILL, 'previa/ver.png')] = process.argv.slice(2);
const arq = fs.existsSync(arqIn) ? path.resolve(arqIn) : path.join(SKILL, arqIn);
const folhas = await (await import(pathToFileURL(arq).href)).default();
const itens = [];
for (const s of folhas) {
  if (!s.quadros) continue;
  for (const n of lista.split(',').filter(Boolean)) {
    const k = Object.keys(s.quadros).find((q) => `${s.nome}:${q}`.endsWith(n));
    if (k && !itens.some((i) => i.nome === k)) itens.push({ nome: k, tela: s.quadros[k] });
  }
}
if (!itens.length) { console.error('Nenhum quadro com esses nomes. Quadros:', folhas.flatMap((s) => Object.keys(s.quadros || {})).join(', ')); process.exit(1); }
salvarPng(prancha(itens, { zoom: +z, colunas: 6, fundo: '#3b2a4f', xadrez: '#3b2a4f' }), out);
console.log(out);
