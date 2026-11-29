// Copia os WAVs que o Mirli gerou para a biblioteca da skill, sem alterar nada.
//
// Uso (da raiz do jogo):
//   node .claude/skills/gerar-audio/kit/organizar.mjs <lote.json>
//
// lote.json é uma lista de sons, um por variação:
//   [{ "categoria": "explosoes", "efeito": "bomba", "variacao": 1,
//      "arquivo": "/caminho/absoluto/que/o/mirli/devolveu.wav",
//      "prompt": "...", "seed": 101, "modelo": "...", "licenca": "...", "uso_comercial": "yes",
//      "id_mirli": "..." }]
//
// Regras: o arquivo do Mirli é COPIADO (o original fica onde está, no ~/.mirli);
// uma variação que já existe na biblioteca nunca é sobrescrita.

import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const SKILL = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const BIBLIOTECA = path.join(SKILL, "biblioteca");
const catalogo = JSON.parse(fs.readFileSync(path.join(SKILL, "efeitos.json"), "utf8"));

const loteArquivo = process.argv[2];
if (!loteArquivo) {
  console.error("Uso: node organizar.mjs <lote.json>");
  process.exit(1);
}
const lote = JSON.parse(fs.readFileSync(loteArquivo, "utf8"));

function ehWav(arquivo) {
  const cabeca = Buffer.alloc(12);
  const fd = fs.openSync(arquivo, "r");
  fs.readSync(fd, cabeca, 0, 12, 0);
  fs.closeSync(fd);
  return cabeca.toString("ascii", 0, 4) === "RIFF" && cabeca.toString("ascii", 8, 12) === "WAVE";
}

// Formato lido do cabeçalho do WAV (chunks "fmt " e "data"): vai para os metadados, que são versionados
// (o WAV não é), para o teste conferir a duração e o hash sem o áudio no git.
function formatoWav(arquivo) {
  const b = fs.readFileSync(arquivo);
  let i = 12, canais = 0, sampleRate = 0, bytesPorSegundo = 0;
  while (i + 8 <= b.length) {
    const id = b.toString("ascii", i, i + 4);
    const tamanho = b.readUInt32LE(i + 4);
    if (id === "fmt ") {
      canais = b.readUInt16LE(i + 10);
      sampleRate = b.readUInt32LE(i + 12);
      bytesPorSegundo = b.readUInt32LE(i + 16);
    }
    if (id === "data" && bytesPorSegundo) {
      const duracao = Math.round((tamanho / bytesPorSegundo) * 1000) / 1000;
      return { duracao_s: duracao, sample_rate: sampleRate, canais };
    }
    i += 8 + tamanho + (tamanho % 2);
  }
  throw new Error(`WAV sem chunk de dados: ${arquivo}`);
}

const sha256 = (arquivo) => crypto.createHash("sha256").update(fs.readFileSync(arquivo)).digest("hex");

let copiados = 0;
for (const som of lote) {
  const { categoria, efeito, variacao, arquivo } = som;
  if (!catalogo.categorias[categoria]?.efeitos[efeito]) {
    console.error(`✗ ${categoria}/${efeito}: não está no efeitos.json. Acrescente lá antes.`);
    process.exitCode = 1;
    continue;
  }
  if (!fs.existsSync(arquivo) || !ehWav(arquivo)) {
    console.error(`✗ ${categoria}/${efeito} v${variacao}: ${arquivo} não existe ou não é WAV.`);
    process.exitCode = 1;
    continue;
  }

  const pasta = path.join(BIBLIOTECA, categoria, efeito, "originais");
  fs.mkdirSync(pasta, { recursive: true });
  const nome = `${efeito}-v${variacao}`;
  const destino = path.join(pasta, `${nome}.wav`);
  if (fs.existsSync(destino)) {
    console.error(`• ${categoria}/${efeito} v${variacao}: já existe, mantido (não sobrescrevo original).`);
    continue;
  }

  fs.copyFileSync(arquivo, destino, fs.constants.COPYFILE_EXCL);
  const meta = { ...som, ...formatoWav(destino), sha256: sha256(destino), arquivo_mirli: arquivo, copiado_em: new Date().toISOString() };
  delete meta.arquivo;
  fs.writeFileSync(path.join(pasta, `${nome}.json`), JSON.stringify(meta, null, 2) + "\n");
  console.log(`✓ ${categoria}/${efeito}/originais/${nome}.wav`);
  copiados++;
}
console.log(`${copiados} arquivo(s) copiado(s) para ${path.relative(process.cwd(), BIBLIOTECA)}/`);
