import sharp from "sharp";
import path from "node:path";
import { attack } from "@/app/game/cave";
import { buildView } from "@/app/game/vision";
import { EMPTY_EXPLORED } from "@/app/lib/explored";
import { createMapChunks } from "@/app/lib/map-chunks";
import { SHEETS } from "@/app/lib/sprites";
import { tilePropsAt } from "@/app/lib/tile-knowledge";
import { paintTileSprites } from "@/app/lib/tile-sprites";
import { VIEW_HEIGHT, VIEW_WIDTH, type PlayerView } from "@/app/types/cave";
import { setCell, setup } from "@/test-utils/cave-fixture";

const STAGES = ["escuro-rachado-1", "escuro-rachado-2", "escuro-rachado-3", "escuro-rachado-4"];

describe("be27 — rachaduras do bloco escuro", () => {
  it("@spec:AC-279 o jogador recebe o estágio da rachadura do bloco escuro a cada golpe", () => {
    const { cave, p1 } = setup();
    p1.position = { x: 6, y: 4 };
    p1.exact = { x: 6, y: 4 };
    setCell(cave.map, 7, 4, "D");

    const stages = [1, 2, 3, 4].map((hit) => {
      expect(attack(cave, "p1", hit * 1000, 0)).toBe("cracked");
      const cracks = buildView(cave, "p1").cracks;
      expect(cracks).toHaveLength(1);
      return cracks[0].stage;
    });
    expect(stages).toEqual([1, 2, 3, 4]);
  });

  it("@spec:AC-280 a folha tem quatro rachaduras do bloco escuro, cada uma contendo a anterior e maior", async () => {
    const file = path.join(process.cwd(), "public/sprites/tiles/caverna.png");
    const { data, info } = await sharp(file).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    const crackPixels = (name: string) => {
      const frame = SHEETS.tiles.frames[name];
      expect(frame).toMatchObject({ w: 16, h: 16 });
      const set = new Set<string>();
      for (let y = 0; y < frame.h; y++) {
        for (let x = 0; x < frame.w; x++) {
          const alpha = data[((frame.y + y) * info.width + frame.x + x) * 4 + 3];
          if (alpha > 0) set.add(`${x},${y}`);
        }
      }
      return set;
    };

    const stages = STAGES.map(crackPixels);
    expect(stages[0].size).toBeGreaterThan(0);
    for (let i = 1; i < stages.length; i++) {
      expect(stages[i].size).toBeGreaterThan(stages[i - 1].size);
      for (const pixel of stages[i - 1]) expect(stages[i].has(pixel)).toBe(true);
    }
  });

  describe("pintura com os sprites", () => {
    const images = Object.values(SHEETS).map((sheet) => sheet.image);
    beforeEach(() => {
      for (const sheet of Object.values(SHEETS)) sheet.image = {} as HTMLImageElement;
    });
    afterEach(() => Object.values(SHEETS).forEach((sheet, i) => (sheet.image = images[i])));

    // Quais quadros da folha de tiles foram desenhados.
    function paintedFrames(char: "D" | "#", stage: number): string[] {
      const drawn: string[] = [];
      const ctx = {
        imageSmoothingEnabled: true,
        drawImage: (_image: unknown, sx: number, sy: number) => {
          const name = Object.entries(SHEETS.tiles.frames).find(([, f]) => f.x === sx && f.y === sy)?.[0];
          if (name) drawn.push(name);
        },
      } as unknown as CanvasRenderingContext2D;
      const props = tilePropsAt((x, y) => (x === 30 && y === 5 ? char : "D"), 30, 5, stage);
      expect(paintTileSprites(ctx, props!, 0, 0)).toBe(true);
      return drawn;
    }

    it("@spec:AC-281 o bloco escuro rachado ganha o quadro do seu estágio; a parede roxa segue com a rachadura única", () => {
      for (const [i, frame] of STAGES.entries()) {
        const drawn = paintedFrames("D", i + 1);
        expect(drawn[0]).toMatch(/^escuro/);
        expect(drawn.at(-1)).toBe(frame);
      }
      expect(paintedFrames("D", 0).some((name) => name.includes("rachad"))).toBe(false);
      expect(paintedFrames("#", 2).at(-1)).toBe("parede-rachada");
    });
  });

  it("@spec:AC-282 mudar o estágio da rachadura repinta a célula", () => {
    const ctx = { fillStyle: "", globalAlpha: 1, fillRect: () => {}, beginPath: () => {}, moveTo: () => {}, lineTo: () => {}, closePath: () => {}, fill: () => {}, clearRect: () => {} };
    const chunks = createMapChunks(() => ({ ctx }));
    const rows = Array.from({ length: VIEW_HEIGHT }, () => "D".repeat(VIEW_WIDTH));
    const view = (stage: number) =>
      ({ rows, origin: { x: 20, y: 0 }, players: [], projectiles: [], cracks: [{ x: 2, y: 2, stage }] }) as unknown as PlayerView;

    chunks.sync(view(1), EMPTY_EXPLORED);
    expect(chunks.sync(view(1), EMPTY_EXPLORED).size).toBe(0);
    expect(chunks.sync(view(2), EMPTY_EXPLORED).size).toBe(1);
  });
});
