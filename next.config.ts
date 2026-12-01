import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Os E2E sobem o próprio servidor com outra pasta de build (NEXT_DIST_DIR):
  // o Next trava uma pasta por dev server, e assim os testes não brigam com o
  // `npm run dev` de quem está jogando.
  distDir: process.env.NEXT_DIST_DIR || ".next",
  // Libera o dev server para quem entra pelo IP da Hamachi de quem hospeda
  // (sem isso o Next bloqueia os assets de dev e a página não hidrata para o
  // colega). Um IP por pessoa que pode hospedar.
  // `*.trycloudflare.com` cobre o túnel do cloudflared (o subdomínio muda a cada execução).
  // `192.168.*.*` e `10.*.*.*` liberam quem joga na mesma rede de casa (Wi-Fi ou cabo), pelo IP local.
  allowedDevOrigins: ["25.29.155.232", "25.29.163.21", "*.trycloudflare.com", "192.168.*.*", "10.*.*.*"],
  experimental: {
    agentFeedback: true,
    useTypeScriptCli: false,
  },
  // O build (Vercel) checa só o código da aplicação: os testes ficam de fora
  // (tsconfig.build.json), senão um tipo velho num teste derruba o deploy.
  typescript: { tsconfigPath: "tsconfig.build.json" },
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
