import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Os E2E sobem o próprio servidor com outra pasta de build (NEXT_DIST_DIR):
  // o Next trava uma pasta por dev server, e assim os testes não brigam com o
  // `npm run dev` de quem está jogando.
  distDir: process.env.NEXT_DIST_DIR || ".next",
  // Libera o dev server para quem entra pelo IP da Hamachi (sem isso o Next
  // bloqueia os assets de dev e a página não hidrata para o colega).
  allowedDevOrigins: ["25.29.155.232"],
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
