import { readFileSync } from "node:fs";
import { render } from "@testing-library/react";
import { ProjectileSprite, projectileScale } from "@/app/components/cave/projectile-sprite";
import sheet from "@/public/sprites/efeitos/projeteis.json";
import type { VisibleProjectile } from "@/app/types/cave";

const shot = (weapon: string | undefined, width?: number): VisibleProjectile => ({ id: 1, x: 0, y: 0, direction: "right", angle: 30, weaponType: "projetil", weapon, width });

describe("be22 — flecha e bala em pixel art", () => {
  it("@spec:AC-247 flecha, bala e tiro genérico usam o seu quadro da folha, animado, pixelado e girado", () => {
    // A folha existe, com 2+ quadros por projétil.
    for (const name of ["flecha", "bala", "tiro"] as const) expect(sheet.animations[name].length).toBeGreaterThanOrEqual(2);
    expect(readFileSync("public/sprites/efeitos/projeteis.png").subarray(1, 4).toString()).toBe("PNG");

    const cases: [string | undefined, string][] = [["Arco", "flecha"], ["Pistola", "bala"], ["Raio Arcano", "tiro"], [undefined, "tiro"]];
    for (const [weapon, sprite] of cases) {
      const { container, unmount } = render(<ProjectileSprite projectile={shot(weapon)} />);
      const el = container.querySelector("[data-sprite]") as HTMLElement;
      expect(el).toHaveAttribute("data-sprite", sprite);
      expect(el).toHaveAttribute("data-frames", "2");
      expect(el).toHaveClass("projectile-pixel");
      expect(el.style.backgroundImage).toContain("/sprites/efeitos/projeteis.png");
      expect(el.style.transform).toContain("rotate(30deg)");
      unmount();
    }

    // Pixelado e animado no CSS.
    const css = readFileSync("app/globals.css", "utf8");
    expect(css).toMatch(/\.projectile-pixel\s*{[^}]*image-rendering:\s*pixelated/);
    expect(css).toMatch(/\.projectile-pixel\s*{[^}]*animation:\s*projectile-frames[^;]*steps\(2\)/);

    // Mais largo, maior.
    expect(projectileScale(0.5)).toBeGreaterThan(projectileScale(0.35));
    const { container } = render(<ProjectileSprite projectile={shot("Arco", 0.5)} />);
    expect((container.firstChild as HTMLElement).style.width).toContain(String(projectileScale(0.5) / 16));
  });
});
