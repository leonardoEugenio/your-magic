// Monta biblioteca/galeria.html: todos os efeitos, por categoria, com as variações lado a lado
// para ouvir e escolher. Marca as já aprovadas (biblioteca/aprovados.json).
//
// Uso (da raiz do jogo):
//   node .claude/skills/gerar-audio/kit/galeria.mjs
// Abra o arquivo no navegador (file://) — os <audio> apontam para os WAVs relativos.

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const SKILL = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const BIBLIOTECA = path.join(SKILL, "biblioteca");
const catalogo = JSON.parse(fs.readFileSync(path.join(SKILL, "efeitos.json"), "utf8"));
const arquivoAprovados = path.join(BIBLIOTECA, "aprovados.json");
const aprovados = fs.existsSync(arquivoAprovados) ? JSON.parse(fs.readFileSync(arquivoAprovados, "utf8")) : {};

// Duração em segundos lida do cabeçalho do WAV (chunks "fmt " e "data").
function duracaoWav(arquivo) {
  const b = fs.readFileSync(arquivo);
  let i = 12, bytesPorSegundo = 0;
  while (i + 8 <= b.length) {
    const id = b.toString("ascii", i, i + 4);
    const tamanho = b.readUInt32LE(i + 4);
    if (id === "fmt ") bytesPorSegundo = b.readUInt32LE(i + 16);
    if (id === "data" && bytesPorSegundo) return tamanho / bytesPorSegundo;
    i += 8 + tamanho + (tamanho % 2);
  }
  return NaN;
}

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

let corpo = "";
let total = 0;
for (const [categoria, cat] of Object.entries(catalogo.categorias)) {
  let linhas = "";
  for (const [efeito, ef] of Object.entries(cat.efeitos)) {
    const pasta = path.join(BIBLIOTECA, categoria, efeito, "originais");
    // Só as variações geradas (com o .json de metadados): cortes e edições ao lado ficam de fora.
    const wavs = fs.existsSync(pasta) ? fs.readdirSync(pasta).filter((f) => f.endsWith(".wav") && fs.existsSync(path.join(pasta, f.replace(/\.wav$/, ".json")))).sort() : [];
    // Aprovado: um nome ("tiro-pistola-v1") ou uma lista, quando o jogo sorteia entre variações.
    const escolhidos = [aprovados[`${categoria}/${efeito}`] ?? []].flat();
    const celulas = wavs.map((wav) => {
      const meta = JSON.parse(fs.readFileSync(path.join(pasta, wav.replace(/\.wav$/, ".json")), "utf8"));
      const rel = path.relative(BIBLIOTECA, path.join(pasta, wav)).split(path.sep).join("/");
      const ok = escolhidos.includes(wav.replace(/\.wav$/, ""));
      total++;
      return `<div class="var${ok ? " ok" : ""}"><b>${esc(wav.replace(/\.wav$/, ""))}${ok ? " ✓" : ""}</b>
        <audio controls preload="none" src="${esc(rel)}"></audio>
        <small>${(meta.duracao_s ?? duracaoWav(path.join(pasta, wav))).toFixed(2)} s · seed ${esc(meta.seed)} · ${esc(meta.modelo)}${meta.referencia ? ` · base ${esc(meta.referencia)}` : ""} · uso comercial: ${esc(meta.uso_comercial)}</small></div>`;
    });
    // Referências baixadas (kit/referencias.mjs buscar): a pessoa escolhe uma para servir de base.
    const pastaRefs = path.join(BIBLIOTECA, categoria, efeito, "referencias");
    const refs = fs.existsSync(pastaRefs) ? fs.readdirSync(pastaRefs).filter((f) => f.endsWith(".wav") && fs.existsSync(path.join(pastaRefs, f.replace(/\.wav$/, ".json")))).sort() : [];
    const celulasRefs = refs.map((wav) => {
      const meta = JSON.parse(fs.readFileSync(path.join(pastaRefs, wav.replace(/\.wav$/, ".json")), "utf8"));
      const rel = path.relative(BIBLIOTECA, path.join(pastaRefs, wav)).split(path.sep).join("/");
      return `<div class="var ref"><b>${esc(wav.replace(/\.wav$/, ""))}</b>
        <audio controls preload="none" src="${esc(rel)}"></audio>
        <small>${Number(meta.duracao_s).toFixed(2)} s · <a href="${esc(meta.pagina)}">${esc(meta.fonte)}</a> · ${esc(meta.titulo)} · ${esc(meta.autor)} · ${esc(meta.licenca)}</small></div>`;
    });
    linhas += `<section><h3>${esc(efeito)} <small>${wavs.length}/${ef.variacoes ?? catalogo.variacoes}</small></h3>
      <p class="prompt">${esc(ef.prompt)}</p>
      ${ef.audicao ? `<p class="prompt">ouve-se até ${ef.audicao.range} células (cheio até ${ef.audicao.fullVolumeRange}, volume ${ef.audicao.volume}, queda ${ef.audicao.falloff})</p>` : ""}
      ${celulasRefs.length ? `<p class="prompt">referências da internet (base para as mutações <code>-mN</code>):</p><div class="vars">${celulasRefs.join("")}</div><p></p>` : ""}
      <div class="vars">${celulas.join("") || "<em>ainda não gerado</em>"}</div></section>`;
  }
  corpo += `<h2>${esc(cat.nome)} <small>${esc(categoria)}</small></h2>${linhas}`;
}

const html = `<!doctype html><html lang="pt-BR"><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Your Magic — sons de combate</title>
<style>
  body { font: 15px/1.4 system-ui, sans-serif; margin: 0 auto; padding: 1.5rem; max-width: 1100px; background: #17131f; color: #eee; }
  h2 { border-bottom: 1px solid #443a58; padding-bottom: .3rem; margin-top: 2.5rem; }
  h2 small, h3 small, small { color: #a99bc4; font-weight: normal; }
  .prompt { color: #a99bc4; font-style: italic; margin: .2rem 0 .6rem; }
  .vars { display: grid; grid-template-columns: repeat(auto-fill, minmax(200px, 1fr)); gap: .6rem; }
  .var { background: #231d30; border: 1px solid #332a45; border-radius: 6px; padding: .5rem; display: flex; flex-direction: column; gap: .3rem; }
  .var.ok { border-color: #6fd38a; }
  .var.ref { border-style: dashed; border-color: #6a8fd3; }
  a { color: #9cc0ff; }
  audio { width: 100%; }
</style>
<h1>Sons de combate — para aprovação</h1>
<p>${total} variação(ões). Diga ao Claude qual variação fica em cada efeito (ex.: "bomba v3, dash v1").</p>
${corpo}</html>`;

fs.mkdirSync(BIBLIOTECA, { recursive: true });
fs.writeFileSync(path.join(BIBLIOTECA, "galeria.html"), html);
console.log(`galeria: ${path.join(BIBLIOTECA, "galeria.html")} (${total} variações)`);
