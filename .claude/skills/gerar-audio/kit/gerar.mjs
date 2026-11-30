// Gera as variações de efeitos do catálogo pelo Mirli local (API HTTP) e escreve o lote para o organizar.
// Retoma de onde parou: variação que já existe no Mirli (mesmas tags e mesmo prompt) não é gerada de novo.
//
// Uso (da raiz do jogo, com o Mirli no ar):
//   node .claude/skills/gerar-audio/kit/gerar.mjs <lote.json> <categoria/efeito> [<categoria/efeito> ...]
// Depois: node .claude/skills/gerar-audio/kit/organizar.mjs <lote.json>
//
// Seed = 1000 × posição do efeito na categoria + N (N = 1 a `variacoes`).

import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const SKILL = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const API = process.env.MIRLI_URL ?? "http://127.0.0.1:17494";
const MODELO = process.env.MIRLI_MODELO ?? "audiocpp-stable-audio-3-sfx";
const catalogo = JSON.parse(fs.readFileSync(path.join(SKILL, "efeitos.json"), "utf8"));

const [saida, ...alvos] = process.argv.slice(2);
if (!saida || alvos.length === 0) {
  console.error("Uso: node gerar.mjs <lote.json> <categoria/efeito> [...]");
  process.exit(1);
}

const json = async (url, opcoes) => (await fetch(`${API}${url}`, opcoes)).json();
const lista = (resposta, chave) => (Array.isArray(resposta) ? resposta : resposta[chave] ?? resposta.items ?? []);

// Licença: só segue com modelo de uso comercial "yes" ou "conditional" (a condição já foi aceita pela pessoa).
const modelo = lista(await json("/api/models"), "models").find((m) => m.id === MODELO);
if (!modelo || !["installed", "loaded"].includes(modelo.status)) throw new Error(`modelo ${MODELO} não está instalado`);
if (!["yes", "conditional"].includes(modelo.license.commercial)) throw new Error(`modelo ${MODELO} não permite uso comercial`);

// O Mirli aceita no máximo 500 por página; erro aqui não pode virar "lista vazia" (geraria tudo de novo).
const respostaSons = await json("/api/sounds?limit=500");
if (respostaSons.detail) throw new Error(`Mirli recusou a lista de sons: ${respostaSons.detail}`);
const existentes = lista(respostaSons, "sounds");
const caminho = (id) => path.join(os.homedir(), ".mirli/sounds", `${id}.wav`);

const lote = [];
for (const alvo of alvos) {
  const [categoria, efeito] = alvo.split("/");
  const efeitos = Object.keys(catalogo.categorias[categoria]?.efeitos ?? {});
  const ef = catalogo.categorias[categoria]?.efeitos[efeito];
  if (!ef) throw new Error(`${alvo} não está no efeitos.json`);
  const posicao = efeitos.indexOf(efeito) + 1;

  // Um efeito pode pedir menos variações (ex.: estilos diferentes, uma de cada).
  for (let n = 1; n <= (ef.variacoes ?? catalogo.variacoes); n++) {
    const seed = 1000 * posicao + n;
    const pronto = existentes.find(
      (s) => s.model === MODELO && s.prompt === ef.prompt && s.seed === seed && (s.tags ?? []).includes(efeito) && fs.existsSync(caminho(s.id)),
    );
    let id = pronto?.id;
    if (id) {
      console.log(`• ${alvo} v${n} (seed ${seed}) já existe no Mirli`);
    } else {
      const inicio = Date.now();
      const { job_id } = await json("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ model: MODELO, prompt: ef.prompt, duration_s: ef.duracao_s, seed, tags: ["your-magic", categoria, efeito] }),
      });
      let job;
      do {
        await new Promise((r) => setTimeout(r, 2000));
        job = await json(`/api/jobs/${job_id}`);
      } while (["queued", "running"].includes(job.status));
      if (job.status !== "done") {
        console.log(`✖ ${alvo} v${n}: ${String(job.error).slice(0, 300)}`);
        process.exitCode = 1;
        continue;
      }
      id = job.result.sounds[0];
      console.log(`✔ ${alvo} v${n} (seed ${seed}) em ${Math.round((Date.now() - inicio) / 1000)}s`);
    }
    lote.push({
      categoria, efeito, variacao: n, arquivo: caminho(id), prompt: ef.prompt, seed,
      modelo: MODELO, licenca: modelo.license.name, uso_comercial: modelo.license.commercial, id_mirli: id,
    });
    fs.writeFileSync(saida, JSON.stringify(lote, null, 1));
  }
}
