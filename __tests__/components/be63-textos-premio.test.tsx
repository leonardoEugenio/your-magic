import { render, screen } from "@testing-library/react";
import { GameAlert } from "@/app/components/cave/game-alert";
import { BATTERY_HINT_DETAIL } from "@/app/components/cave/help-hints";
import { shopItem } from "@/app/game/shop";
import { NOTICE_INFO } from "@/app/lib/notice-info";
import { mineradora } from "@/app/lib/tutorial/scenes-base";

describe("be63 — textos do prêmio dividido", () => {
  it("@spec:AC-577 o alerta na tela mostra o saldo da extração", () => {
    const own = { industrial: 18, points: 45 };
    render(<GameAlert code="MINER_DONE" team="azul" balance={{ own, shares: [{ username: "bruno", team: "azul", ...own }] }} onClose={() => {}} />);
    expect(screen.getByRole("alert")).toHaveTextContent("Saldo da extração");
    expect(screen.getByRole("alert")).toHaveTextContent("Você ganhou 18 de industrial e 45 materiais.");
    expect(screen.getByRole("alert")).toHaveTextContent("bruno: 18 de industrial e 45 materiais");
    expect(screen.getByText("bruno")).toHaveClass("text-[#93c5fd]"); // a cor do time azul
  });

  it("@spec:AC-578 avisos, balão, loja e tutorial dizem que o prêmio é dividido", () => {
    expect(NOTICE_INFO.MINER_ON_OWN.message).toContain("dividido pelo tempo");
    expect(NOTICE_INFO.MINER_ON_ENEMY.message).toContain("levem parte do prêmio, com 50% a menos");
    expect(BATTERY_HINT_DETAIL).toContain("divida pelo tempo");
    expect(shopItem("bateria").weapon.description).toContain("divididos pelo tempo");
    expect(shopItem("bateria").weapon.description).toContain("50% a menos");
    expect(mineradora.steps.map((step) => step.say).join(" ")).toContain("divididos pelo tempo");
  });
});
