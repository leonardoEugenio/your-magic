// =====================================================================
//  elevenlabs.mjs: gera variações de um efeito pela API de efeitos sonoros da ElevenLabs (na nuvem),
//  como alternativa ao Mirli local. Escreve direto na biblioteca, no mesmo formato do organizar.mjs:
//    biblioteca/<categoria>/<efeito>/originais/<efeito>-eN.wav + .json   (o "e" marca ElevenLabs)
//  A galeria (galeria.mjs) mostra junto com as outras. RETOMA: variação que já existe não é refeita.
//
//  Uso (da raiz do jogo):
//    node .claude/skills/gerar-audio/kit/elevenlabs.mjs [--variacoes 2] <categoria/efeito> [...]
//    node .claude/skills/gerar-audio/kit/elevenlabs.mjs --saldo          só mostra o plano e o uso
//
//  A chave fica no .env da raiz (ELEVENLABS_API_KEY=sk_...). Só o texto do efeito vai para a ElevenLabs.
//  Cada geração é cobrada na conta da pessoa: gere só o que ela pediu, e confira o plano (licença
//  comercial) antes de levar um som para o jogo.
// =====================================================================
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const SKILL = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const RAIZ = path.resolve(SKILL, "../../..");
const BIBLIOTECA = path.join(SKILL, "biblioteca");
const API = "https://api.elevenlabs.io/v1";
const MODELO = "elevenlabs-sound-effects";
// A API aceita de 0,5 a 22 segundos.
const DURACAO_MIN = 0.5;

function chave() {
  if (process.env.ELEVENLABS_API_KEY?.startsWith("sk_")) return process.env.ELEVENLABS_API_KEY;
  const env = path.join(RAIZ, ".env");
  const linhas = fs.existsSync(env) ? fs.readFileSync(env, "utf8").split("\n") : [];
  const achada = linhas.map((linha) => linha.match(/^ELEVENLABS_API_KEY=(sk_\S+)/)?.[1]).filter(Boolean).pop();
  if (!achada) throw new Error("Falta ELEVENLABS_API_KEY=sk_... no .env da raiz do projeto.");
  return achada;
}

async function saldo(key) {
  const resposta = await fetch(`${API}/user/subscription`, { headers: { "xi-api-key": key } });
  const dados = await resposta.json();
  return { plano: dados.tier, usados: dados.character_count, limite: dados.character_limit };
}

async function gerar(key, prompt, duracao) {
  const resposta = await fetch(`${API}/sound-generation`, {
    method: "POST",
    headers: { "xi-api-key": key, "Content-Type": "application/json" },
    body: JSON.stringify({ text: prompt, duration_seconds: Math.max(DURACAO_MIN, duracao), prompt_influence: 0.5 }),
  });
  if (!resposta.ok) throw new Error(`ElevenLabs respondeu ${resposta.status}: ${(await resposta.text()).slice(0, 300)}`);
  return Buffer.from(await resposta.arrayBuffer());
}

const duracaoDe = (arquivo) => Number(spawnSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", arquivo], { encoding: "utf8" }).stdout.trim());

const args = process.argv.slice(2);
const key = chave();
if (args.includes("--saldo")) {
  console.log(await saldo(key));
  process.exit(0);
}
const iVar = args.indexOf("--variacoes");
const quantas = iVar >= 0 ? Number(args[iVar + 1]) : 2;
const alvos = args.filter((arg, i) => !arg.startsWith("--") && i !== iVar + 1);
const catalogo = JSON.parse(fs.readFileSync(path.join(SKILL, "efeitos.json"), "utf8"));
const antes = await saldo(key);
let geradas = 0;

for (const alvo of alvos) {
  const [categoria, efeito] = alvo.split("/");
  const ef = catalogo.categorias[categoria]?.efeitos[efeito];
  if (!ef) { console.error(`  ? ${alvo}: não está no efeitos.json`); continue; }
  const pasta = path.join(BIBLIOTECA, categoria, efeito, "originais");
  fs.mkdirSync(pasta, { recursive: true });
  for (let n = 1; n <= quantas; n++) {
    const nome = `${efeito}-e${n}`;
    const wav = path.join(pasta, `${nome}.wav`);
    if (fs.existsSync(wav)) { console.log(`  = ${nome} (já existe)`); continue; }
    const mp3 = path.join(pasta, `${nome}.tmp.mp3`);
    fs.writeFileSync(mp3, await gerar(key, ef.prompt, ef.duracao_s));
    const conv = spawnSync("ffmpeg", ["-v", "error", "-y", "-i", mp3, "-ar", "44100", wav]);
    fs.rmSync(mp3);
    if (conv.status !== 0) { console.error(`  ! ${nome}: ffmpeg falhou`); continue; }
    const meta = {
      categoria, efeito, variacao: `e${n}`, prompt: ef.prompt, seed: "sem seed (nuvem)", modelo: MODELO,
      licenca: `ElevenLabs, plano ${antes.plano}`, uso_comercial: "conferir o plano da conta",
      duracao_s: duracaoDe(wav), sample_rate: 44100, sha256: crypto.createHash("sha256").update(fs.readFileSync(wav)).digest("hex"), gerado_em: new Date().toISOString(),
    };
    fs.writeFileSync(path.join(pasta, `${nome}.json`), JSON.stringify(meta, null, 2));
    geradas++;
    console.log(`  + ${categoria}/${nome}  ${meta.duracao_s.toFixed(2)} s`);
  }
}
const depois = await saldo(key);
console.log(`\n${geradas} gerações. Plano ${depois.plano}: uso ${antes.usados} -> ${depois.usados} de ${depois.limite}.`);
