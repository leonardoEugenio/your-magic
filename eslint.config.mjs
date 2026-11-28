import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";
import noCommentedCode from "./eslint-rules/no-commented-code.mjs";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    plugins: {
      local: { rules: { "no-commented-code": noCommentedCode } },
    },
    rules: {
      // Dead code
      "@typescript-eslint/no-unused-vars": "error",
      "local/no-commented-code": "error",

      // File size limit
      "max-lines": ["error", { max: 150, skipBlankLines: true, skipComments: true }],

      // Nested if/else and chained ternaries
      "max-depth": ["error", 3],
      "no-nested-ternary": "error",

      // JSX complexity
      "react/jsx-max-depth": ["error", { max: 3 }],
      "no-restricted-syntax": [
        "error",
        {
          selector: "JSXOpeningElement > *:nth-child(11)",
          message:
            "JSX elements must not have more than 10 props. Consider grouping related props into an object.",
        },
      ],
    },
  },
  {
    // Componentes base de app/components/ui (shadcn/base-ui): um único
    // arquivo por primitiva agrupa várias subpartes pequenas (Trigger,
    // Content, Item...) por convenção da própria lib geradora — não faz
    // sentido fatiar em vários arquivos como no resto do app.
    files: ["app/components/ui/**/*.tsx"],
    rules: {
      "max-lines": "off",
    },
  },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    // Pasta de build do servidor dos E2E (playwright.config.ts).
    ".next-e2e/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    // Git worktrees usados pelo workflow de specs: cópias locais do
    // repositório, não devem ser relintadas junto com o projeto principal.
    ".claude/worktrees/**",
    // Biblioteca interna do skill spec-driven: tooling, não é código do app.
    ".claude/skills/**",
  ]),
]);

export default eslintConfig;
