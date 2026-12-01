import { defineConfig, devices } from "@playwright/test";
import dotenv from "dotenv";

dotenv.config({ path: ".env.test" });

const E2E_PORT = Number(process.env.E2E_PORT ?? 3100);
const E2E_URL = `http://localhost:${E2E_PORT}`;

export default defineConfig({
  testDir: "./app/tests",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  // Sala e caverna únicas na memória do servidor: E2E sempre num worker só.
  workers: 1,
  reporter: "html",
  use: {
    baseURL: E2E_URL,
    trace: "on-first-retry",
  },

  // Servidor próprio dos testes, sempre novo: porta e pasta de build
  // separadas do `npm run dev` de quem está jogando (que pode estar com
  // código antigo, já que o server.ts não recarrega sozinho).
  webServer: {
    // Começa sem cache: o cache persistente do Turbopack chegou a servir um
    // globals.css antigo (sem os keyframes novos) mesmo num servidor recém-aberto.
    command: "rm -rf .next-e2e && npm run dev",
    url: E2E_URL,
    reuseExistingServer: false,
    // Semente fixa: o mapa (e a base onde o jogador nasce) é o mesmo em todo teste.
    // IA falsa e previsível no lugar do Gemini (app/services/weapon-generator.ts).
    // Forja por IA ligada só aqui (be14: desligada por padrão), para os E2E dela.
    env: { MAP_SEED: "1", PORT: String(E2E_PORT), NEXT_DIST_DIR: ".next-e2e", WEAPON_AI: "fake", NEXT_PUBLIC_WEAPON_FORGE: "on" },
  },

  projects: [
    { name: "setup", testMatch: /.*\.setup\.ts/ },
    { name: "chromium", use: { ...devices["Desktop Chrome"] }, dependencies: ["setup"] },
    { name: "firefox", use: { ...devices["Desktop Firefox"] }, dependencies: ["setup"] },
    { name: "webkit", use: { ...devices["Desktop Safari"] }, dependencies: ["setup"] },
  ],
});
