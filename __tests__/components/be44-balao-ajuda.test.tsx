import { render, screen } from "@testing-library/react";
import { DropFlagHint, HelpHints } from "@/app/components/cave/help-hints";
import { StatusBars } from "@/app/components/cave/status-bars";
import { FlagArrow } from "@/app/components/cave/flag-arrow";
import { SHEETS } from "@/app/lib/sprites";
import type { PlayerView } from "@/app/types/cave";

// be44: convites da tecla F num balão de pixel art em cima do alvo, e os textos de evento em destaque.

const base = { team: "vermelho", origin: { x: 10, y: 10 }, players: [], houses: [] } as unknown as PlayerView;
const view = (extra: Partial<PlayerView>) => ({ ...base, ...extra }) as PlayerView;
const frames = (el: Element) => Array.from(el.querySelectorAll("[data-item-icon]")).map((icon) => icon.getAttribute("data-item-icon"));

describe("be44 — balões de ajuda", () => {
  it("@spec:AC-439 o convite da loja aparece num balão de pixel art com a tecla F, em cima da loja do próprio time", () => {
    const houses = [
      { team: "azul", shop: { x: 40, y: 4 } },
      { team: "vermelho", shop: { x: 12, y: 7 } },
    ] as PlayerView["houses"];
    render(<HelpHints view={view({ shopNear: true, houses, selfAt: { x: 12, y: 9 } })} />);
    const balloon = screen.getByRole("status");
    expect(balloon).toHaveAttribute("data-hud", "interact-hint");
    expect(balloon).toHaveAttribute("data-at", "12,7");
    expect(balloon.textContent).toBe("F: abrir a loja");
    expect(frames(balloon)).toEqual(expect.arrayContaining(["balao-esq", "balao-meio", "balao-dir", "balao-rabo", "tecla"]));
    expect(balloon.querySelector<HTMLElement>('[data-item-icon="balao-meio"]')!.style.backgroundImage.replaceAll('"', "")).toBe(`url(${SHEETS.hudBalao.url})`);
    expect(balloon.querySelector("[data-key]")).toHaveTextContent("F");
  });

  it("@spec:AC-439 armazém, torreta e aliado: o balão fica em cima de cada um", () => {
    const { rerender } = render(<HelpHints view={view({ warehouse: { near: true, at: { x: 3, y: 4 } } as PlayerView["warehouse"] })} />);
    expect(screen.getByRole("status")).toHaveAttribute("data-at", "3,4");

    rerender(<HelpHints view={view({ turretReload: { amount: 50, stock: 50, affordable: true, at: { x: 8, y: 2 } } })} />);
    expect(screen.getByRole("status")).toHaveAttribute("data-hud", "turret-reload");
    expect(screen.getByRole("status")).toHaveAttribute("data-at", "8,2");

    const ally = { username: "Ana", x: 2, y: 1 } as PlayerView["players"][number];
    rerender(<HelpHints view={view({ healHint: { username: "Ana" }, players: [ally], turretReload: { amount: 50, stock: 50, affordable: true, at: { x: 8, y: 2 } } })} />);
    const heal = screen.getByRole("status");
    expect(heal).toHaveAttribute("data-hud", "heal-hint");
    expect(heal).toHaveAttribute("data-at", "12,11");
    expect(heal.textContent).toBe("Aperte F para curar Ana");
  });
});

describe("be44 — balões da bandeira e da mineradora", () => {
  it("@spec:AC-454 perto da bandeira inimiga, o balão 'F: Para pegar a bandeira' fica em cima dela; perto do encaixe, 'F: ligar a mineradora'", () => {
    const { rerender } = render(<HelpHints view={view({ flagPickup: { x: 150, y: 30 }, shopNear: true })} />);
    const flag = screen.getByRole("status");
    expect(flag).toHaveAttribute("data-hud", "flag-hint");
    expect(flag).toHaveAttribute("data-at", "150,30");
    expect(flag.textContent).toBe("F: Para pegar a bandeira");
    expect(flag.querySelector("[data-key='F']")).not.toBeNull();

    rerender(<HelpHints view={view({ batteryDock: { x: 60, y: 5 } })} />);
    const dock = screen.getByRole("status");
    expect(dock).toHaveAttribute("data-hud", "battery-hint");
    expect(dock).toHaveAttribute("data-at", "60,5");
    // be51 (AC-503): abaixo vem a explicação do evento.
    expect(dock.textContent).toMatch(/^F: ligar a mineradora/);
  });

  it("@spec:AC-454 com a bandeira na mão, um balão menor em cima do próprio boneco diz para levar a bandeira para a base ou apertar G, com a tecla G dourada", () => {
    const { rerender } = render(<DropFlagHint carrying at={{ x: 10, y: 9 }} />);
    const balloon = screen.getByRole("status");
    expect(balloon).toHaveAttribute("data-hud", "drop-flag-hint");
    expect(balloon).toHaveAttribute("data-at", "10,9");
    expect(balloon).toHaveAttribute("data-size", "small");
    const lines = Array.from(balloon.querySelectorAll("[data-line]")).map((line) => line.textContent);
    expect(lines).toEqual(["Leve a bandeira para sua base", "G Para soltar"]);
    expect(balloon.querySelector("[data-key='G']")).not.toBeNull();
    rerender(<DropFlagHint carrying={false} at={{ x: 10, y: 9 }} />);
    expect(screen.queryByRole("status")).toBeNull();
  });
});

describe("be44 — textos de ajuda e de evento em destaque", () => {
  it("@spec:AC-449 os balões e os avisos entram quicando e pulsam, dourados para o que dá para fazer e vermelhos para o que falta", () => {
    render(<HelpHints view={view({ turretReload: { amount: 0, stock: 0, affordable: false, at: { x: 8, y: 2 } } })} />);
    const balloon = screen.getByRole("status");
    expect(balloon).toHaveAttribute("data-tone", "danger");
    expect(balloon.querySelector(".help-pop")).not.toBeNull();
    expect(balloon.querySelector(".text-lg.font-black")).not.toBeNull();
  });

  it("@spec:AC-449 'Sem munição: aperte R' vem em vermelho, com letra grande e a tecla R dourada", () => {
    render(<StatusBars health={100} slot={{ name: "Pistola", weapon_type: "projetil", status: "pronta", ammo: 0, ammoCapacity: 12 } as never} />);
    const alert = screen.getByRole("alert");
    expect(alert).toHaveTextContent("Sem munição: aperte R");
    const box = alert.querySelector<HTMLElement>("[data-tone]")!;
    expect(box).toHaveAttribute("data-tone", "danger");
    expect(box).toHaveClass("help-pop", "text-lg", "font-black", "border-4");
    expect(box.style.textShadow).not.toBe("");
    expect(alert.querySelector("[data-key='R']")).not.toBeNull();
  });

  it("@spec:AC-449 o aviso de quem está com a sua bandeira vem no destaque vermelho", () => {
    render(<FlagArrow hidden={false} view={view({ flagStates: [{ team: "vermelho", status: "carried", carrier: "Bia", angle: 90 }] as PlayerView["flagStates"] })} />);
    const label = screen.getByText("Bia está com a sua bandeira");
    expect(label).toHaveAttribute("data-tone", "danger");
    expect(label).toHaveClass("help-pop", "text-lg", "font-black");
  });
});
