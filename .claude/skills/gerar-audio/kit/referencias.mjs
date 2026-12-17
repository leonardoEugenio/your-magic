// Referências da internet para um efeito: busca por palavras-chave em inglês no Freesound (só CC0) e no
// Pixabay, baixa as 3 melhores para a pessoa escolher, e depois gera mutações locais da escolhida.
//
// Uso (da raiz do jogo; o efeito já precisa estar no efeitos.json):
//   node .claude/skills/gerar-audio/kit/referencias.mjs buscar <categoria/efeito> "<palavras em inglês>" [--max-s 3]
//   node .claude/skills/gerar-audio/kit/referencias.mjs mutar  <categoria/efeito> ref-N [--quantas 5]
//
// buscar → biblioteca/<categoria>/<efeito>/referencias/ref-N.wav (+ ref-N.json com fonte, autor, licença e link)
// mutar  → biblioteca/<categoria>/<efeito>/originais/<efeito>-mK.wav (+ .json com a receita do ffmpeg)
//
// Chaves (ao menos uma): FREESOUND_API_KEY (freesound.org/apiv2/apply) e PIXABAY_API_KEY (pixabay.com/api/docs).
// A API oficial do Pixabay só documenta imagens e vídeos: a rota de áudio (PIXABAY_AUDIO_URL) é tentada e,
// se não responder com resultados, o Pixabay é pulado com aviso. Nunca sobrescreve um arquivo existente.

import { execFileSync } from "node:child_process";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const SKILL = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const BIBLIOTECA = path.join(SKILL, "biblioteca");
const catalogo = JSON.parse(fs.readFileSync(path.join(SKILL, "efeitos.json"), "utf8"));
const PIXABAY_AUDIO_URL = process.env.PIXABAY_AUDIO_URL ?? "https://pixabay.com/api/audio/";
const QUANTAS_REFERENCIAS = 3;
const CABECALHO = { "User-Agent": "your-magic-sfx-kit/1.0" };

const [comando, alvo, terceiro, ...resto] = process.argv.slice(2);
const opcao = (nome, padrao) => {
  const i = resto.indexOf(nome);
  return i >= 0 ? Number(resto[i + 1]) : padrao;
};

if (!["buscar", "mutar"].includes(comando) || !alvo?.includes("/") || !terceiro) {
  console.error('Uso: node referencias.mjs buscar <categoria/efeito> "<palavras em inglês>" [--max-s 3]');
  console.error("     node referencias.mjs mutar <categoria/efeito> ref-N [--quantas 5]");
  process.exit(1);
}
const [categoria, efeito] = alvo.split("/");
const ef = catalogo.categorias[categoria]?.efeitos[efeito];
if (!ef) {
  console.error(`✗ ${alvo} não está no efeitos.json. Acrescente lá antes.`);
  process.exit(1);
}
const pastaEfeito = path.join(BIBLIOTECA, categoria, efeito);
const pastaReferencias = path.join(pastaEfeito, "referencias");

const ffmpeg = (args) => execFileSync("ffmpeg", ["-hide_banner", "-loglevel", "error", ...args]);
const duracaoDe = (arquivo) =>
  Number(execFileSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", arquivo]).toString().trim());
const sha256 = (arquivo) => crypto.createHash("sha256").update(fs.readFileSync(arquivo)).digest("hex");
const escreverJson = (arquivo, dados) => fs.writeFileSync(arquivo, JSON.stringify(dados, null, 2) + "\n", { flag: "wx" });

// Próximo número livre de um prefixo numa pasta ("ref-" → ref-4 se já há ref-1..3).
function proximoNumero(pasta, prefixo) {
  if (!fs.existsSync(pasta)) return 1;
  const usados = fs.readdirSync(pasta).map((f) => f.match(new RegExp(`^${prefixo}(\\d+)\\.`))?.[1]).filter(Boolean).map(Number);
  return usados.length ? Math.max(...usados) + 1 : 1;
}

// ---------- buscar ----------

async function buscarFreesound(palavras, maxS) {
  const chave = process.env.FREESOUND_API_KEY;
  if (!chave) return { aviso: "FREESOUND_API_KEY não definida", sons: [] };
  const url = new URL("https://freesound.org/apiv2/search/text/");
  url.searchParams.set("query", palavras);
  // Só CC0: domínio público, uso comercial e modificação sem pedir crédito.
  url.searchParams.set("filter", `license:"Creative Commons 0" duration:[0.05 TO ${maxS}]`);
  url.searchParams.set("fields", "id,name,tags,duration,license,username,url,previews");
  url.searchParams.set("page_size", "15");
  url.searchParams.set("token", chave);
  const resposta = await fetch(url, { headers: CABECALHO });
  if (!resposta.ok) return { aviso: `Freesound respondeu HTTP ${resposta.status}`, sons: [] };
  const dados = await resposta.json();
  const sons = (dados.results ?? [])
    .filter((s) => s.previews?.["preview-hq-mp3"] && String(s.license).includes("publicdomain/zero"))
    .map((s) => ({
      fonte: "freesound", id: s.id, titulo: s.name, tags: s.tags ?? [], duracao_s: s.duration, autor: s.username,
      pagina: s.url, licenca: "CC0 1.0", uso_comercial: "yes", baixar: s.previews["preview-hq-mp3"],
    }));
  return { sons };
}

// A rota de áudio do Pixabay não é documentada: o formato da resposta é lido com cuidado e,
// sem resultado reconhecível, a fonte é pulada.
async function buscarPixabay(palavras, maxS) {
  const chave = process.env.PIXABAY_API_KEY;
  if (!chave) return { aviso: "PIXABAY_API_KEY não definida", sons: [] };
  const url = new URL(PIXABAY_AUDIO_URL);
  url.searchParams.set("key", chave);
  url.searchParams.set("q", palavras.slice(0, 100));
  url.searchParams.set("per_page", "15");
  let dados;
  try {
    const resposta = await fetch(url, { headers: CABECALHO });
    if (!resposta.ok) return { aviso: `Pixabay sem rota de áudio (HTTP ${resposta.status})`, sons: [] };
    dados = await resposta.json();
  } catch (erro) {
    return { aviso: `Pixabay sem rota de áudio (${erro.message})`, sons: [] };
  }
  const primeiroMp3 = (obj) =>
    Object.values(obj ?? {}).flatMap((v) => (typeof v === "string" ? [v] : typeof v === "object" ? [primeiroMp3(v)] : []))
      .find((v) => /^https:\/\/.+\.(mp3|ogg|wav)(\?|$)/i.test(v ?? ""));
  const sons = (Array.isArray(dados?.hits) ? dados.hits : [])
    .map((h) => ({
      fonte: "pixabay", id: h.id, titulo: h.title ?? h.name ?? String(h.id), tags: String(h.tags ?? "").split(/,\s*/).filter(Boolean),
      duracao_s: h.duration, autor: h.user, pagina: h.pageURL, licenca: "Pixabay Content License", uso_comercial: "yes",
      baixar: primeiroMp3(h),
    }))
    .filter((s) => s.baixar && !(s.duracao_s > maxS));
  return sons.length ? { sons } : { aviso: "Pixabay não devolveu áudio para esta busca", sons: [] };
}

async function buscar(palavras) {
  const maxS = opcao("--max-s", Math.max(3, (ef.duracao_s ?? 1) * 3));
  const [freesound, pixabay] = await Promise.all([buscarFreesound(palavras, maxS), buscarPixabay(palavras, maxS)]);
  for (const { aviso } of [freesound, pixabay]) if (aviso) console.log(`• ${aviso}`);

  // Alterna as fontes (cada uma já vem por relevância) para não sair tudo de um lugar só.
  const candidatos = [];
  for (let i = 0; i < 15; i++) candidatos.push(...[freesound.sons[i], pixabay.sons[i]].filter(Boolean));
  if (candidatos.length === 0) {
    console.error("✗ nenhuma referência encontrada. Tente outras palavras-chave (em inglês) ou um --max-s maior.");
    process.exit(1);
  }

  fs.mkdirSync(pastaReferencias, { recursive: true });
  let baixadas = 0;
  for (const som of candidatos) {
    if (baixadas === QUANTAS_REFERENCIAS) break;
    const n = proximoNumero(pastaReferencias, "ref-");
    const nome = `ref-${n}`;
    const bruto = path.join(pastaReferencias, `${nome}.baixado`);
    const wav = path.join(pastaReferencias, `${nome}.wav`);
    try {
      const resposta = await fetch(som.baixar, { headers: CABECALHO });
      if (!resposta.ok) throw new Error(`HTTP ${resposta.status}`);
      fs.writeFileSync(bruto, Buffer.from(await resposta.arrayBuffer()), { flag: "wx" });
      // WAV estéreo 44,1 kHz, igual aos do Mirli: a galeria e as mutações leem um formato só.
      ffmpeg(["-i", bruto, "-ac", "2", "-ar", "44100", "-c:a", "pcm_s16le", "-n", wav]);
    } catch (erro) {
      console.log(`• ${som.fonte} ${som.id}: não baixou (${erro.message}), pulei`);
      fs.rmSync(wav, { force: true }); // arquivo nosso, recém-criado e incompleto
      continue;
    } finally {
      fs.rmSync(bruto, { force: true });
    }
    const meta = { ...som, palavras_chave: palavras, duracao_s: duracaoDe(wav), sha256: sha256(wav), baixado_em: new Date().toISOString() };
    escreverJson(path.join(pastaReferencias, `${nome}.json`), meta);
    console.log(`✓ ${nome}: ${som.fonte} · "${som.titulo}" · ${meta.duracao_s.toFixed(2)} s · ${som.autor} · ${som.licenca}`);
    console.log(`  ${wav}`);
    baixadas++;
  }
}

// ---------- mutar ----------

// PRNG pequeno com seed: a mesma seed refaz a mesma receita.
function sorteador(seed) {
  let a = seed >>> 0;
  return (min, max) => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    const r = ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    return Math.round((min + r * (max - min)) * 1000) / 1000;
  };
}

// Mutações pequenas: o som continua reconhecível, mas não é a mesma gravação.
function receita(seed) {
  const sortear = sorteador(seed);
  return {
    tom: sortear(0.9, 1.12), // fita mais rápida/lenta: muda tom e tamanho juntos (~ -2 a +2 semitons)
    tempo: sortear(0.92, 1.08), // corrige o tamanho sem mexer no tom
    eq_hz: Math.round(Math.exp(sortear(Math.log(200), Math.log(6000)))),
    eq_db: sortear(-5, 5),
    passa_alta_hz: Math.round(sortear(30, 120)),
    passa_baixa_hz: Math.round(sortear(9000, 16000)),
    ganho_db: sortear(-2, 2),
  };
}

function filtros(r, duracaoMax) {
  return [
    "silenceremove=start_periods=1:start_threshold=-50dB",
    `asetrate=${Math.round(44100 * r.tom)}`, "aresample=44100", `atempo=${r.tempo}`,
    `equalizer=f=${r.eq_hz}:t=q:w=1:g=${r.eq_db}`,
    `highpass=f=${r.passa_alta_hz}`, `lowpass=f=${r.passa_baixa_hz}`,
    `volume=${r.ganho_db}dB`,
    `atrim=0:${duracaoMax}`,
    // Fim sem estalo: inverte, aplica fade de entrada de 30 ms e desinverte.
    "areverse", "afade=t=in:d=0.03", "areverse",
  ].join(",");
}

function mutar(nomeReferencia) {
  const wavReferencia = path.join(pastaReferencias, `${nomeReferencia}.wav`);
  const jsonReferencia = path.join(pastaReferencias, `${nomeReferencia}.json`);
  if (!fs.existsSync(wavReferencia) || !fs.existsSync(jsonReferencia)) {
    console.error(`✗ ${nomeReferencia} não existe em ${pastaReferencias}. Rode o buscar antes.`);
    process.exit(1);
  }
  const referencia = JSON.parse(fs.readFileSync(jsonReferencia, "utf8"));
  const quantas = opcao("--quantas", 5);
  const duracaoMax = Math.max(ef.duracao_s ?? 1, 0.3) * 1.5;
  const pasta = path.join(pastaEfeito, "originais");
  fs.mkdirSync(pasta, { recursive: true });
  const numeroReferencia = Number(nomeReferencia.replace("ref-", ""));

  for (let i = 0; i < quantas; i++) {
    const k = proximoNumero(pasta, `${efeito}-m`);
    const nome = `${efeito}-m${k}`;
    const destino = path.join(pasta, `${nome}.wav`);
    const seed = 100 * numeroReferencia + k;
    const r = receita(seed);
    ffmpeg(["-i", wavReferencia, "-af", filtros(r, duracaoMax), "-ac", "2", "-ar", "44100", "-c:a", "pcm_s16le", "-n", destino]);
    const duracao = duracaoDe(destino);
    escreverJson(path.join(pasta, `${nome}.json`), {
      categoria, efeito, variacao: `m${k}`, origem: "mutacao", seed, receita: r,
      modelo: "ffmpeg (mutação da referência)", referencia: nomeReferencia,
      referencia_fonte: referencia.fonte, referencia_pagina: referencia.pagina, referencia_autor: referencia.autor,
      licenca: referencia.licenca, uso_comercial: referencia.uso_comercial,
      duracao_s: duracao, sample_rate: 44100, canais: 2, sha256: sha256(destino), gerado_em: new Date().toISOString(),
    });
    console.log(`✓ ${nome}: tom ×${r.tom}, tempo ×${r.tempo}, eq ${r.eq_db} dB em ${r.eq_hz} Hz · ${duracao.toFixed(2)} s`);
  }
}

if (comando === "buscar") await buscar(terceiro);
else mutar(terceiro);
