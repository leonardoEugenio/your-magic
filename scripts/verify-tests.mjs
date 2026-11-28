#!/usr/bin/env node
// Roda Jest (unit/service/API/componente) e Playwright (E2E, app/tests/**)
// e funde os dois num único JSON no formato jest-json (testResults ->
// assertionResults -> {fullName, title, status}), que é o que
// onp-spec verify já sabe interpretar (config.reporter = "jest-json").
// onpspec.config.json não suporta dois testCommand/reporter ao mesmo
// tempo — este wrapper é o jeito de expor as duas suítes como uma só.

import { spawnSync } from "node:child_process";
import { readFileSync, writeFileSync, mkdirSync, existsSync } from "node:fs";
import path from "node:path";

const root = process.cwd();
const verificationDir = path.join(root, ".spec/verification");
const jestOut = path.join(verificationDir, "raw-jest.json");
const playwrightOut = path.join(verificationDir, "raw-playwright.json");
const mergedOut = path.join(verificationDir, "raw.json");

mkdirSync(verificationDir, { recursive: true });

function run(cmd, args, extraEnv = {}) {
  return spawnSync(cmd, args, {
    cwd: root,
    encoding: "utf-8",
    maxBuffer: 128 * 1024 * 1024,
    env: { ...process.env, ...extraEnv },
    stdio: ["ignore", "pipe", "pipe"],
  });
}

const jestProc = run("npx", ["jest", "--json", `--outputFile=${jestOut}`]);
if (jestProc.stderr) process.stderr.write(jestProc.stderr);

// Só chromium aqui, de propósito: firefox/webkit rodando em paralelo com
// chromium compartilham a MESMA sessão autenticada (storageState de
// app/tests/auth/login.setup.ts é uma sessão real, uma linha no banco) —
// um teste de Logout num projeto derruba a sessão que outro projeto ainda
// está usando. webkit também falta lib de sistema neste sandbox
// (libavif16 e afins; `playwright install-deps` pede sudo). O gate do
// verify prova a REGRA (uma vez basta); cobertura cross-browser continua
// disponível rodando `npx playwright test` manualmente com todos os projetos.
// --workers=1: o jogo tem uma única sala e uma única caverna na memória do
// servidor — arquivos E2E rodando em paralelo mexeriam no mesmo estado.
const playwrightProc = run(
  "npx",
  ["playwright", "test", "--project=setup", "--project=chromium", "--workers=1", "--reporter=json"],
  { PLAYWRIGHT_JSON_OUTPUT_NAME: playwrightOut },
);
if (playwrightProc.stdout) process.stdout.write(playwrightProc.stdout);
if (playwrightProc.stderr) process.stderr.write(playwrightProc.stderr);

const testResults = [];

if (existsSync(jestOut)) {
  const jestData = JSON.parse(readFileSync(jestOut, "utf-8"));
  for (const suite of jestData.testResults || []) testResults.push(suite);
}

// Suítes do Playwright aninham describe blocks em suite.suites
// recursivamente; specs (um por título de teste) ficam em suite.specs.
function collectSpecs(suite, acc) {
  for (const spec of suite.specs || []) acc.push(spec);
  for (const child of suite.suites || []) collectSpecs(child, acc);
}

// test.status: "expected" (passou) | "unexpected" (falhou) | "skipped" |
// "flaky" (falhou em alguma tentativa, passou na última — conta como
// prova, é o próprio Playwright quem decidiu o retry).
function resolveStatus(test) {
  if (test.status === "expected" || test.status === "flaky") return "passed";
  if (test.status === "skipped") return "pending";
  return "failed";
}

if (existsSync(playwrightOut)) {
  const playwrightData = JSON.parse(readFileSync(playwrightOut, "utf-8"));
  const specs = [];
  for (const suite of playwrightData.suites || []) collectSpecs(suite, specs);

  const assertionResults = [];
  for (const spec of specs) {
    for (const test of spec.tests || []) {
      assertionResults.push({ fullName: spec.title, title: spec.title, status: resolveStatus(test) });
    }
  }
  testResults.push({ assertionResults });
}

writeFileSync(mergedOut, `${JSON.stringify({ testResults }, null, 2)}\n`);

// Lint faz parte do gate: os padrões do projeto (CLAUDE.md) também são prova.
const lintProc = run("npx", ["eslint", "."]);
if (lintProc.stdout) process.stdout.write(lintProc.stdout);
if (lintProc.status !== 0) process.stderr.write("✘ eslint encontrou problemas — o gate não passa com lint quebrado.\n");

const failed = [jestProc, playwrightProc, lintProc].some((proc) => proc.status !== 0);
process.exit(failed ? 1 : 0);
