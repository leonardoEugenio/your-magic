import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Os E2E sobem o próprio servidor com outra pasta de build (NEXT_DIST_DIR):
  // o Next trava uma pasta por dev server, e assim os testes não brigam com o
  // `npm run dev` de quem está jogando.
  distDir: process.env.NEXT_DIST_DIR || ".next",
  experimental: {
    agentFeedback: true,
    useTypeScriptCli: false,
  },
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
