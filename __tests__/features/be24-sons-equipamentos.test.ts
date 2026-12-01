/** @jest-environment node */
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { soundProfileSchema } from "@/app/lib/sound-schema";

// be24: biblioteca de sons dos equipamentos gerada pela skill gerar-audio (Mirli local).
// Os WAVs ficam fora do git; os metadados (.json ao lado de cada WAV) são versionados e
// guardam formato, duração e hash — é sobre eles que estes testes trabalham.

const RAIZ = path.resolve(__dirname, "../..");
const SKILL = path.join(RAIZ, ".claude/skills/gerar-audio");
const catalogo = JSON.parse(fs.readFileSync(path.join(SKILL, "efeitos.json"), "utf8"));
const arquivoAprovados = path.join(SKILL, "biblioteca", "aprovados.json");
const aprovados: Record<string, string | string[]> = fs.existsSync(arquivoAprovados)
  ? JSON.parse(fs.readFileSync(arquivoAprovados, "utf8"))
  : {};
const aprovada = (som: string, meta: { efeito: string; variacao: number }) =>
  [aprovados[som] ?? []].flat().includes(`${meta.efeito}-v${meta.variacao}`);

const SONS = [
  "disparos-projeteis/tiro-pistola",
  "disparos-projeteis/flecha-voo",
  "disparos-projeteis/flecha-acerta",
  "dash-movimento/dash",
  "explosoes/bomba",
  "colisoes-blocos/bloco-quebra",
  "maquinas/clique-mineradora",
  "socos-impactos/acerto-jogador",
  "socos-impactos/dano-recebido",
] as const;

type Meta = {
  categoria: string;
  efeito: string;
  variacao: number;
  prompt: string;
  seed: number;
  modelo: string;
  licenca: string;
  uso_comercial: string;
  duracao_s: number;
  sample_rate: number;
  sha256: string;
};

function efeitoDoCatalogo(som: string) {
  const [categoria, efeito] = som.split("/");
  return catalogo.categorias[categoria]?.efeitos[efeito];
}

function pastaOriginais(som: string) {
  return path.join(SKILL, "biblioteca", som, "originais");
}

function metadados(som: string): Meta[] {
  const pasta = pastaOriginais(som);
  if (!fs.existsSync(pasta)) return [];
  return fs
    .readdirSync(pasta)
    .filter((nome) => nome.endsWith(".json"))
    .sort()
    .map((nome) => JSON.parse(fs.readFileSync(path.join(pasta, nome), "utf8")));
}

// Arquivos de uma pasta, recursivo (sem node_modules).
function arquivos(pasta: string): string[] {
  if (!fs.existsSync(pasta)) return [];
  return fs.readdirSync(pasta, { withFileTypes: true }).flatMap((entrada) => {
    const caminho = path.join(pasta, entrada.name);
    if (entrada.isDirectory()) return entrada.name === "node_modules" ? [] : arquivos(caminho);
    return [caminho];
  });
}

describe("be24 — sons dos equipamentos", () => {
  it.each(SONS)("@spec:AC-267 %s tem as variações v1 a v5, com o prompt do catálogo e sementes diferentes", (som) => {
    const metas = metadados(som);
    expect(metas.map((meta) => meta.variacao).sort()).toEqual([1, 2, 3, 4, 5]);
    const efeito = efeitoDoCatalogo(som);
    for (const meta of metas) expect(meta.prompt).toBe(efeito.prompt);
    expect(new Set(metas.map((meta) => meta.seed)).size).toBe(5);
  });

  it.each(SONS)("@spec:AC-268 %s: cada variação é WAV a 44,1 kHz com o hash certo, e a aprovada dura de 0,04 s até o catálogo + 0,5 s", (som) => {
    const { duracao_s: duracaoDoCatalogo } = efeitoDoCatalogo(som);
    const metas = metadados(som);
    expect(metas).toHaveLength(5);
    for (const meta of metas) {
      expect(meta.sample_rate).toBe(44100);
      // A faixa de duração vale para o que vai para o jogo (aprovadas); as outras são só opções.
      if (aprovada(som, meta)) {
        expect(meta.duracao_s).toBeGreaterThan(0.04);
        expect(meta.duracao_s).toBeLessThanOrEqual(duracaoDoCatalogo + 0.5);
      }
      expect(meta.sha256).toMatch(/^[0-9a-f]{64}$/);
      // O WAV não vai para o git: confere o hash quando ele está no disco.
      const wav = path.join(pastaOriginais(som), `${meta.efeito}-v${meta.variacao}.wav`);
      if (fs.existsSync(wav)) {
        const hash = crypto.createHash("sha256").update(fs.readFileSync(wav)).digest("hex");
        expect(hash).toBe(meta.sha256);
        expect(fs.readFileSync(wav).toString("ascii", 8, 12)).toBe("WAVE");
      }
    }
  });

  it.each(SONS)("@spec:AC-269 %s: modelo e licença registrados, com uso comercial permitido", (som) => {
    const metas = metadados(som);
    expect(metas).toHaveLength(5);
    for (const meta of metas) {
      expect(meta.modelo).toBeTruthy();
      expect(meta.licenca).toBeTruthy();
      expect(["yes", "conditional"]).toContain(meta.uso_comercial);
    }
  });

  it.each(SONS)("@spec:AC-273 %s tem perfil de audição válido e prompt seco", (som) => {
    const efeito = efeitoDoCatalogo(som);
    expect(soundProfileSchema.safeParse(efeito.audicao).success).toBe(true);
    expect(efeito.prompt).toContain("close mic");
    expect(efeito.prompt).toContain("dry");
    expect(efeito.prompt).not.toMatch(/\bcave\b/i);
  });

  it("@spec:AC-270 só as variações aprovadas entram em public/sounds e só o catálogo monta caminho de áudio", () => {
    const variacoes = new Set(Object.values(aprovados).flat());
    const audioPublico = arquivos(path.join(RAIZ, "public")).filter((arquivo) => /\.(wav|ogg|mp3)$/i.test(arquivo));
    for (const arquivo of audioPublico) {
      expect(path.dirname(arquivo)).toBe(path.join(RAIZ, "public/sounds"));
      expect(variacoes.has(path.basename(arquivo).replace(/\.\w+$/, ""))).toBe(true);
    }

    const catalogo = path.join(RAIZ, "app/lib/sound-catalog.ts");
    const codigo = arquivos(path.join(RAIZ, "app")).filter((arquivo) => /\.(ts|tsx)$/.test(arquivo));
    const referencias = codigo.filter((arquivo) => {
      const texto = fs.readFileSync(arquivo, "utf8");
      if (/gerar-audio\/(biblioteca|prontos)/i.test(texto)) return true;
      // Caminho de arquivo de áudio entre aspas: só o catálogo monta.
      return arquivo !== catalogo && /["'`][^"'`\n]*\.(wav|ogg|mp3)["'`]/i.test(texto);
    });
    expect(referencias).toEqual([]);
  });
});
