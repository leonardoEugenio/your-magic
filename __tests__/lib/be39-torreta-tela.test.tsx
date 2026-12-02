import { render, screen, within } from "@testing-library/react";
import { BuildWheel } from "@/app/components/cave/build-wheel";
import { STRUCTURES } from "@/app/types/structure";
import { ProjectileSprite } from "@/app/components/cave/projectile-sprite";
import { TurretReloadHint, turretReloadText } from "@/app/components/cave/turret-reload-hint";
import { spawnPlayer } from "@/app/game/cave";
import { newTurret } from "@/app/game/turret-catalog";
import { buildView } from "@/app/game/vision";
import { SHEETS, turretSheet } from "@/app/lib/sprites";
import { structureArt } from "@/app/lib/structure-art";
import { turnStep } from "@/app/lib/turret-scene";
import type { Cave } from "@/app/types/cave";
import type { Team } from "@/app/types/room";
import { place, setup } from "@/test-utils/cave-fixture";

// Torreta na tela (be39): a bala, o convite de recarga, a torreta à vista e o ícone.

function putTurret(cave: Cave, x: number, y: number, team: Team, angle = 0) {
  cave.structures.set(y * cave.map.width + x, { type: "torreta", team, health: 200, ownerId: "p1", turret: { ...newTurret("torreta", team), angle } });
}

describe("torreta na tela (be39)", () => {
  it("@spec:AC-399 a bala da torreta é desenhada com a arte da bala da pistola", () => {
    render(<ProjectileSprite projectile={{ id: 1, x: 0, y: 0, direction: "right", angle: 30, weaponType: "projetil", weapon: "Torreta" }} />);
    expect(screen.getByRole("img", { name: "Projétil" })).toHaveAttribute("data-sprite", "bala");
  });

  it("@spec:AC-400 perto da própria torreta a view traz o convite, e a tela mostra o texto ou a falta de materiais", () => {
    const { cave, p1 } = setup();
    putTurret(cave, 4, 3, "vermelho");
    putTurret(cave, 2, 5, "azul");
    place(p1, 5, 3);
    p1.points = 25;
    p1.industrial = 5;
    expect(buildView(cave, "p1").turretReload).toEqual({ amount: 50, matter: 25, industrial: 5, affordable: true });
    render(<TurretReloadHint reload={buildView(cave, "p1").turretReload} />);
    expect(screen.getByRole("status")).toHaveTextContent("F para recarregar 50 por 25 materiais + 5 industriais");

    p1.industrial = 4;
    expect(turretReloadText(buildView(cave, "p1").turretReload!)).toBe("Materiais insuficientes");
    place(p1, 2, 4);
    expect(buildView(cave, "p1").turretReload).toBeUndefined();
    place(p1, 5, 3);
    p1.dead = { cause: { how: "mine" }, until: Infinity };
    expect(buildView(cave, "p1").turretReload).toBeUndefined();
    const { container } = render(<TurretReloadHint />);
    expect(container).toBeEmptyDOMElement();
  });

  it("@spec:AC-402 a view leva o ângulo da torreta (munição só para o time) e a tela tem a base do time e o cano", () => {
    const { cave, p1 } = setup();
    const enemy = spawnPlayer(cave, "p2", "morgana", "azul");
    place(p1, 4, 4);
    place(enemy, 5, 5);
    putTurret(cave, 3, 4, "vermelho", 45);
    const mine = buildView(cave, "p1").structures?.find((s) => s.type === "torreta");
    const theirs = buildView(cave, "p2").structures?.find((s) => s.type === "torreta");
    expect(mine).toMatchObject({ team: "vermelho", health: 200, turret: { angle: 45, ammo: 50 } });
    expect(theirs?.turret).toEqual({ angle: 45 });

    for (const team of ["vermelho", "azul"] as const) expect(turretSheet(team).frames.torreta).toBeDefined();
    expect(SHEETS.torretaCano.frames.cano).toMatchObject({ ax: 0.5, ay: 0.5 });
    expect(structureArt({ type: "torreta", team: "azul", damaged: false }).length).toBeGreaterThan(0);
    // O cano desenhado gira pelo caminho mais curto e para exatamente no ângulo do servidor.
    expect(turnStep(170, -170, 5)).toBe(175);
    expect(turnStep(10, 12, 5)).toBe(12);
  });

  it("@spec:AC-403 o menu de construção mostra a torreta com o ícone próprio e os dois preços", () => {
    expect(SHEETS.itens.frames.torreta).toBeDefined();
    // be44: o menu de construção virou a roda (build-wheel.tsx); a torreta tem o desenho próprio e os dois preços.
    render(<BuildWheel team="vermelho" item="muro" warehouse={{ points: 100, industrial: 10 }} onPick={() => {}} onLeave={() => {}} onDismiss={() => {}} />);
    const button = screen.getByRole("button", { name: /Torreta/ });
    expect(button.querySelector('[data-item-icon="torreta-vermelho"]')).not.toBeNull();
    expect(button).toHaveTextContent(`4${STRUCTURES.torreta.name}${STRUCTURES.torreta.cost}${STRUCTURES.torreta.industrialCost}`);
    expect(within(button).getByText(String(STRUCTURES.torreta.industrialCost))).toHaveClass("text-red-400");
  });
});
