/**
 * @jest-environment node
 */
import { readFileSync } from "node:fs";
import path from "node:path";
import nextConfig from "@/next.config";

const read = (file: string) => readFileSync(path.join(process.cwd(), file), "utf-8");

describe("publicação do servidor do jogo", () => {
  it("@spec:AC-351 a imagem empacota e roda só o servidor do jogo, na porta do Fly com checagem em /health", () => {
    const scripts = JSON.parse(read("package.json")).scripts;
    expect(scripts["build:game"]).toMatch(/esbuild game-server\.ts --bundle --platform=node .*--outfile=dist\/game-server\.js/);
    expect(scripts["start:game"]).toBe("NODE_ENV=production node dist/game-server.js");

    const dockerfile = read("Dockerfile");
    expect(dockerfile).toMatch(/RUN npm run build:game/);
    expect(dockerfile).toMatch(/CMD \["npm", "run", "start:game"\]/);
    expect(dockerfile).toMatch(/ENV PORT=8080/);

    const fly = read("fly.toml");
    expect(fly).toMatch(/internal_port = 8080/);
    expect(fly).toMatch(/path = "\/health"/);
    expect(fly).toMatch(/auto_stop_machines = "off"/);
    expect(fly).toMatch(/min_machines_running = 1/);
  });

  it("@spec:AC-352 o build da Vercel checa os tipos só do código da aplicação, sem os testes", () => {
    expect(nextConfig.typescript?.tsconfigPath).toBe("tsconfig.build.json");
    const build = JSON.parse(read("tsconfig.build.json"));
    expect(build.extends).toBe("./tsconfig.json");
    expect(build.exclude).toEqual(expect.arrayContaining(["__tests__", "test-utils", "app/tests"]));
  });
});
