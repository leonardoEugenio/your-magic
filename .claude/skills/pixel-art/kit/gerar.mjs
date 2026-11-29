// =====================================================================
//  gerar.mjs: roda toda a arte de ../arte/ e salva:
//    public/sprites/<nome>.png + .json   (o que o jogo carrega; JSON = spritesheet do PixiJS)
//    .claude/skills/pixel-art/previa/    (pranchas ampliadas + galeria.html animada, só pra conferir)
//
//  Uso (da raiz do jogo):
//    node .claude/skills/pixel-art/kit/gerar.mjs            tudo
//    node .claude/skills/pixel-art/kit/gerar.mjs aventureiro só os arquivos de arte com esse pedaço no nome
//
//  Cada arquivo de ../arte/**/*.mjs exporta `default function () { return [ ...folhas ] }`, onde cada folha é
//    { nome: 'personagens/aventureiro-vermelho', quadros: { nome: Tela }, animacoes?, ancora?, ancoras?, fps? }
//  ou uma prévia solta (não vai pro jogo):  { previa: 'cena-exemplo', tela: Tela, zoom?: 4 }
// =====================================================================
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { folha, salvarPng, png } from './pixel.mjs';
import { prancha } from './previa.mjs';

const AQUI = path.dirname(fileURLToPath(import.meta.url));
const SKILL = path.resolve(AQUI, '..');
const RAIZ = path.resolve(SKILL, '../../..');
const SAIDA = path.join(RAIZ, 'public/sprites');
const PREVIA = path.join(SKILL, 'previa');
const filtro = process.argv[2] || '';

const arquivos = [];
(function varrer(d) { for (const f of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, f.name); if (f.isDirectory()) varrer(p); else if (f.name.endsWith('.mjs')) arquivos.push(p); } })(path.join(SKILL, 'arte'));
const escolhidos = arquivos.filter((a) => a.includes(filtro)).sort();
if (!escolhidos.length) { console.error(`Nenhum arquivo de arte com "${filtro}".`); process.exit(1); }

fs.mkdirSync(PREVIA, { recursive: true });
const galeria = [];
for (const arq of escolhidos) {
  const mod = await import(pathToFileURL(arq).href);
  const saidas = await mod.default();
  for (const s of saidas) {
    if (s.previa) {
      salvarPng(s.zoom ? s.tela.ampliada(s.zoom) : s.tela, path.join(PREVIA, `${s.previa}.png`));
      console.log(`  prévia  ${path.relative(RAIZ, path.join(PREVIA, s.previa + '.png'))}`);
      continue;
    }
    const pngArq = path.join(SAIDA, `${s.nome}.png`);
    const { img, json } = folha(s.quadros, { animacoes: s.animacoes, ancora: s.ancora, ancoras: s.ancoras, colunas: s.colunas, arquivoPng: pngArq });
    salvarPng(img, pngArq);
    fs.writeFileSync(path.join(SAIDA, `${s.nome}.json`), JSON.stringify(json, null, 1));
    const itens = Object.entries(s.quadros).map(([nome, tela]) => ({ nome, tela }));
    const base = s.nome.replace(/\//g, '_');
    salvarPng(prancha(itens, { zoom: s.zoomPrevia || 6, titulo: s.nome }), path.join(PREVIA, `${base}.png`));
    galeria.push({ nome: s.nome, png: png(img).toString('base64'), json, fps: s.fps || 8 });
    console.log(`  sprite  public/sprites/${s.nome}.png  (${Object.keys(s.quadros).length} quadros, ${img.w}x${img.h})`);
  }
}

// galeria.html: abre no navegador e mostra cada animação rodando, ampliada, como no jogo
const html = `<!doctype html><meta charset="utf-8"><title>Galeria pixel art</title>
<style>body{margin:0;background:#140e1c;color:#d8cdea;font:14px system-ui;padding:16px}h2{font-size:15px;color:#f2c24a;margin:24px 0 8px}
.g{display:flex;flex-wrap:wrap;gap:12px}.c{background:#1f1729;border-radius:8px;padding:8px;text-align:center}canvas{image-rendering:pixelated;display:block;margin:auto}
small{display:block;margin-top:4px;color:#9a8cb4}</style>
<h1 style="font-size:18px">Galeria pixel art (gerada por gerar.mjs)</h1><div id="r"></div>
<script>const G=${JSON.stringify(galeria)};const Z=5;
for(const s of G){const h=document.createElement('h2');h.textContent=s.nome;r.appendChild(h);const g=document.createElement('div');g.className='g';r.appendChild(g);
const img=new Image();img.src='data:image/png;base64,'+s.png;
const anims=Object.keys(s.json.animations).length?s.json.animations:Object.fromEntries(Object.keys(s.json.frames).map(k=>[k,[k]]));
for(const [nome,qs] of Object.entries(anims)){const f0=s.json.frames[qs[0]].frame;const c=document.createElement('canvas');c.width=f0.w*Z;c.height=f0.h*Z;const d=document.createElement('div');d.className='c';d.appendChild(c);const l=document.createElement('small');l.textContent=nome;d.appendChild(l);g.appendChild(d);
const x=c.getContext('2d');x.imageSmoothingEnabled=false;let i=0;const draw=()=>{const f=s.json.frames[qs[i%qs.length]].frame;x.clearRect(0,0,c.width,c.height);x.drawImage(img,f.x,f.y,f.w,f.h,0,0,f.w*Z,f.h*Z);i++;};img.decode().then(()=>{draw();setInterval(draw,1000/s.fps);});}}
</script>`;
fs.writeFileSync(path.join(PREVIA, 'galeria.html'), html);
console.log(`\nPronto. Prévia: ${path.relative(RAIZ, PREVIA)}/ (abra galeria.html no navegador)`);
