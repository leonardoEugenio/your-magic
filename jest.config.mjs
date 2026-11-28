import nextJest from "next/jest.js";

const createJestConfig = nextJest({ dir: "./" });

/** @type {import('jest').Config} */
const config = {
  coverageProvider: "v8",
  testEnvironment: "jsdom",
  setupFilesAfterEnv: ["<rootDir>/jest.setup.ts"],
  // O SWC do next/jest reescreve o alias @/* dentro de imports/requires,
  // mas jest.mock() recebe a string literal antes desse passo — sem este
  // mapeamento, jest.mock("@/...") não resolve o módulo.
  moduleNameMapper: {
    "^@/(.*)$": "<rootDir>/$1",
  },
  // .claude/** não é código da aplicação: worktrees/** são cópias git
  // worktree de outras features em andamento (onp-spec-driven) — o alias @/*
  // resolveria pro repo principal, rodando os testes contra o código errado
  // — e skills/** traz o motor da skill, cujo parsers/spec.js casa com o
  // testMatch *.spec.js sem ser teste. app/tests/** é a
  // suíte do Playwright — o testMatch
  // default do Jest também casa com *.spec.ts, e o pacote @playwright/test
  // não roda sob o runtime do Jest (quebra ao importar playwright-core).
  testPathIgnorePatterns: [
    "<rootDir>/node_modules/",
    "<rootDir>/.claude/",
    "<rootDir>/app/tests/",
  ],
};

export default createJestConfig(config);
