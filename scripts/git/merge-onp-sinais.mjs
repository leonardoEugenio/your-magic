#!/usr/bin/env node
// Merge driver do git para .spec/verification/sinais.json (onp-spec-driven).
//
// sinais.json não é texto solto — é um dicionário chaveado por
// `codigo::feature::ref`, onde cada entrada é um contador que só cresce
// (ocorrencias, primeiraVez, ultimaVez, gitRev). Toda branch de spec roda
// `audit` contra o projeto INTEIRO, então duas branches divergentes quase
// sempre tocam as mesmas chaves com contagens diferentes — um merge de
// texto trava nisso o tempo todo. Como a estrutura é somável, dá pra
// mesclar sem intervenção humana: por chave, soma o delta de cada lado
// desde a base (evita contar duas vezes o que já vinha da base), pega a
// primeira ocorrência mais antiga e a última mais recente.
//
// Instalado via scripts/git/setup-merge-driver.sh + .gitattributes
// (`.spec/verification/sinais.json merge=onp-sinais`). Chamado pelo git
// como: merge-onp-sinais.mjs [base] [ours] [theirs] — grava o resultado
// em [ours] (é o que o git espera de um merge driver) e sai com 0 sempre,
// porque essa mesclagem nunca é ambígua o bastante pra justificar um
// conflito manual.

import { readFileSync, writeFileSync } from 'node:fs';

function carregar(caminho) {
  try {
    const bruto = readFileSync(caminho, 'utf-8').trim();
    if (!bruto) return { schema: 1, sinais: {} };
    const dados = JSON.parse(bruto);
    if (!dados.sinais || typeof dados.sinais !== 'object') dados.sinais = {};
    return dados;
  } catch {
    return { schema: 1, sinais: {} };
  }
}

const [, , baseArq, oursArq, theirsArq] = process.argv;
if (!baseArq || !oursArq || !theirsArq) {
  console.error('uso: merge-onp-sinais.mjs <base> <ours> <theirs>');
  process.exit(2);
}

const base = carregar(baseArq);
const ours = carregar(oursArq);
const theirs = carregar(theirsArq);

const chaves = new Set([...Object.keys(ours.sinais), ...Object.keys(theirs.sinais)]);
const mesclado = {};

for (const chave of chaves) {
  const b = base.sinais[chave];
  const o = ours.sinais[chave];
  const t = theirs.sinais[chave];

  if (o && t) {
    const baseOcorrencias = b ? b.ocorrencias : 0;
    const ocorrencias = Math.max(
      o.ocorrencias + t.ocorrencias - baseOcorrencias,
      o.ocorrencias,
      t.ocorrencias
    );
    const primeiraVez = [o.primeiraVez, t.primeiraVez, b?.primeiraVez]
      .filter(Boolean)
      .sort()[0];
    const maisRecente = Date.parse(o.ultimaVez) >= Date.parse(t.ultimaVez) ? o : t;
    mesclado[chave] = {
      codigo: o.codigo,
      feature: o.feature,
      ref: o.ref,
      ocorrencias,
      primeiraVez,
      ultimaVez: maisRecente.ultimaVez,
      gitRev: maisRecente.gitRev,
    };
  } else {
    mesclado[chave] = o || t;
  }
}

const resultado = {
  schema: base.schema || ours.schema || theirs.schema || 1,
  sinais: mesclado,
};

writeFileSync(oursArq, `${JSON.stringify(resultado, null, 2)}\n`);
process.exit(0);
