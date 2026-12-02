import { render, screen, within } from "@testing-library/react";
import { BuildCard, pieceDescription } from "@/app/components/cave/build-card";
import { BuildWheel } from "@/app/components/cave/build-wheel";
import { TURRETS } from "@/app/game/turret-catalog";
import { SHEETS } from "@/app/lib/sprites";
import { STRUCTURES } from "@/app/types/structure";

// be44: o desenho da torreta na roda e o card da peça escolhida.

describe("be44 — torreta da roda e card da construção", () => {
  it("@spec:AC-450 a casa da torreta na roda mostra a torreta inteira da folha hud/construcao, na cor do time", () => {
    expect(SHEETS.hudConstrucao.frames["torreta-vermelho"]).toMatchObject({ w: 16, h: 16 });
    expect(SHEETS.hudConstrucao.frames["torreta-azul"]).toMatchObject({ w: 16, h: 16 });
    render(<BuildWheel team="azul" item="muro" onPick={() => {}} onLeave={() => {}} onDismiss={() => {}} />);
    const icon = screen.getByRole("button", { name: /Torreta/ }).querySelector<HTMLElement>('[data-item-icon="torreta-azul"]')!;
    expect(icon.style.backgroundImage.replaceAll('"', "")).toBe(`url(${SHEETS.hudConstrucao.url})`);
  });

  it("@spec:AC-451 o card traz o desenho, o nome, o preço, a descrição com a vida e a ajuda dos botões", () => {
    render(<BuildCard type="portao" team="vermelho" warehouse={{ points: 10, industrial: 0 }} />);
    const card = screen.getByRole("region", { name: "Construindo: Portão" });
    expect(card.querySelector('[data-item-icon="portao"]')).not.toBeNull();
    expect(within(card).getByRole("heading", { name: "Portão" })).toBeInTheDocument();
    expect(card).toHaveTextContent(pieceDescription("portao"));
    expect(pieceDescription("portao")).toContain(`Vida ${STRUCTURES.portao.health}`);
    expect(card).toHaveTextContent(String(STRUCTURES.portao.cost));
    expect(card).toHaveTextContent("Esquerdo: construir · Direito: remover · C: sair ou trocar");
    expect(card.querySelector("[data-turret-ammo]")).toBeNull();
  });

  it("@spec:AC-451 o card da torreta diz o alcance, a rajada, o dano e qual bala ela usa", () => {
    render(<BuildCard type="torreta" team="azul" warehouse={{ points: 100, industrial: 5 }} />);
    const card = screen.getByRole("region", { name: "Construindo: Torreta" });
    const { range, burst, damage, reload } = TURRETS.torreta;
    expect(card).toHaveTextContent(`até ${range} blocos: rajadas de ${burst} tiros de ${damage} de dano`);
    const ammo = card.querySelector("[data-turret-ammo]")!;
    expect(ammo).toHaveTextContent(`Usa munição média do armazém · F perto dela recarrega ${reload.amount}`);
    expect(ammo.querySelector('[data-item-icon="municao-media"]')).not.toBeNull();
    // O industrial que o armazém não paga fica vermelho.
    expect(within(card).getByText(String(STRUCTURES.torreta.industrialCost))).toHaveClass("text-red-400");
  });
});
