// =====================================================================
//  limpar.mjs: prepara um som aprovado para o jogo, sem chiado e sem sobra.
//    1. som gravado baixo (pico abaixo de -20 dB, que o jogo teria de aumentar muito, aumentando o
//       chiado junto): tira o ruído de fundo (redução de ruído do ffmpeg, que acompanha o chiado).
//       Som gravado forte não passa por ela: em fumaça, vento e explosão o "ruído" é o próprio som.
//    2. corta o começo e o fim onde só sobra chiado: fica o trecho entre o primeiro e o último
//       pedaço de 5 ms que passa de (pico - CORTE_DB)
//    3. entrada de 3 ms e saída suave (sem estalo no corte)
//    4. mono e pico em -1 dB (a distância e o lado quem dá é o jogo), em MP3 de 96 kbps
//  Lê de prontos/ (o aprovado, intocado) e escreve em public/sounds/<nome>.mp3.
//
//  Uso (da raiz do jogo): node .claude/skills/gerar-audio/kit/limpar.mjs <nome> [...]
//  Ex.:  node .claude/skills/gerar-audio/kit/limpar.mjs menu-clique-e4 menu-abre-e3
//  Mostra, de cada um, a duração antes e depois e o volume médio (rmsDb) para o sound-catalog.ts.
// =====================================================================
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const SKILL = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const RAIZ = path.resolve(SKILL, "../../..");
const TAXA = 44100;
const BLOCO = Math.round(TAXA * 0.005);
// O que fica: tudo que passa de (pico - CORTE_DB). Abaixo disso, no começo e no fim, é chiado.
const CORTE_DB = 35;
const ENTRADA_S = 0.003;
// Saída: uma fração do som que sobra, entre 15 e 60 ms.
const SAIDA_MIN_S = 0.015;
const SAIDA_MAX_S = 0.06;
const SO_GRAVE = "highpass=f=40";
const LIMPEZA = `${SO_GRAVE},afftdn=nr=20:nf=-60:tn=1`;
const BAIXO_DB = -20;

function amostras(arquivo, filtro) {
  const args = ["-v", "error", "-i", arquivo, ...(filtro ? ["-af", filtro] : []), "-ac", "1", "-ar", String(TAXA), "-f", "s16le", "-"];
  const saida = spawnSync("ffmpeg", args, { maxBuffer: 1 << 28 }).stdout;
  return new Int16Array(saida.buffer, saida.byteOffset, saida.length / 2);
}

const dbDe = (xs) => {
  let soma = 0;
  for (const x of xs) soma += x * x;
  const rms = Math.sqrt(soma / Math.max(1, xs.length)) / 32768;
  return rms > 0 ? 20 * Math.log10(rms) : -120;
};

function acharArquivo(nome) {
  const pasta = path.join(SKILL, "prontos");
  for (const categoria of fs.readdirSync(pasta)) {
    const arquivo = path.join(pasta, categoria, `${nome}.wav`);
    if (fs.existsSync(arquivo)) return arquivo;
  }
  throw new Error(`${nome}: não está em prontos/`);
}

for (const nome of process.argv.slice(2)) {
  const origem = acharArquivo(nome);
  let picoOriginal = 0;
  for (const x of amostras(origem)) picoOriginal = Math.max(picoOriginal, Math.abs(x));
  const filtro = 20 * Math.log10(Math.max(1, picoOriginal) / 32768) < BAIXO_DB ? LIMPEZA : SO_GRAVE;
  const limpo = amostras(origem, filtro);
  const blocos = [];
  for (let i = 0; i + BLOCO <= limpo.length; i += BLOCO) blocos.push(dbDe(limpo.subarray(i, i + BLOCO)));
  const pico = Math.max(...blocos);
  const vivos = blocos.map((db, i) => (db >= pico - CORTE_DB ? i : -1)).filter((i) => i >= 0);
  const inicio = Math.max(0, vivos[0] - 1) * BLOCO / TAXA;
  const fim = (vivos[vivos.length - 1] + 1) * BLOCO / TAXA;
  const duracao = fim - inicio;
  const saida = Math.min(SAIDA_MAX_S, Math.max(SAIDA_MIN_S, duracao * 0.25));
  const destino = path.join(RAIZ, "public/sounds", `${nome}.mp3`);
  const recorte = `${filtro},atrim=start=${inicio.toFixed(4)}:end=${fim.toFixed(4)},asetpts=PTS-STARTPTS,afade=t=in:d=${ENTRADA_S},afade=t=out:st=${(duracao - saida).toFixed(4)}:d=${saida.toFixed(4)}`;
  // Primeiro passa sem ganho para medir o pico; depois grava com o pico em -1 dB.
  const medido = amostras(origem, recorte);
  let maximo = 0;
  for (const x of medido) maximo = Math.max(maximo, Math.abs(x));
  const ganho = -1 - 20 * Math.log10(Math.max(1, maximo) / 32768);
  const gravou = spawnSync("ffmpeg", ["-v", "error", "-y", "-i", origem, "-af", `${recorte},volume=${ganho.toFixed(2)}dB`, "-ac", "1", "-ar", String(TAXA), "-c:a", "libmp3lame", "-b:a", "96k", destino]);
  if (gravou.status !== 0) throw new Error(`${nome}: ffmpeg falhou`);
  const final = amostras(destino);
  const original = amostras(origem);
  console.log(`${nome.padEnd(24)} ${filtro === LIMPEZA ? "sem chiado" : "só corte  "} ${(original.length / TAXA).toFixed(2)} s -> ${(final.length / TAXA).toFixed(2)} s   rmsDb ${dbDe(final).toFixed(1)}   ganho ${ganho >= 0 ? "+" : ""}${ganho.toFixed(1)} dB`);
}
