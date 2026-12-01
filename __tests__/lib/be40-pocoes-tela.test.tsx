import { render, screen } from "@testing-library/react";
import { HealHint } from "@/app/components/cave/heal-hint";
import { InteractHint } from "@/app/components/cave/interact-hint";
import { fKeyAction } from "@/app/lib/f-key";
import { HEAL_BUBBLES_MS, healBubbleFrame } from "@/app/lib/heal-bubbles";
import { SHEETS } from "@/app/lib/sprites";
import { weaponArt } from "@/app/lib/weapon-art";
import { SHOP_ITEMS } from "@/app/game/shop";
import type { PlayerView } from "@/app/types/cave";

// Poções de vida na tela (be40): ícones, convite do F, a decisão da tecla e as bolhas.

const viewWith = (extra: Partial<PlayerView>) => extra as PlayerView;

describe("poções de vida na tela (be40)", () => {
  it("@spec:AC-407 cada poção tem o ícone do seu tamanho na folha de itens", () => {
    const potions = SHOP_ITEMS.filter((item) => item.weapon.potion);
    expect(potions.map((item) => weaponArt(item.weapon.name, item.weapon.weapon_type)?.frame)).toEqual(["pocao-vida-pequena", "pocao-vida-media", "pocao-vida-grande"]);
    for (const frame of ["pocao-vida-pequena", "pocao-vida-media", "pocao-vida-grande"]) {
      expect(SHEETS.itens.frames[frame]).toMatchObject({ w: 16, h: 16 });
    }
  });

  it("@spec:AC-412 o convite diz 'Aperte F para curar {nome}' e some sem aliado ferido colado", () => {
    const { rerender } = render(<HealHint hint={{ username: "Ana" }} />);
    expect(screen.getByRole("status").textContent).toBe("Aperte F para curar Ana");
    rerender(<HealHint hint={undefined} />);
    expect(screen.queryByRole("status")).toBeNull();
  });

  it("@spec:AC-414 com o convite de cura, F cura antes da loja, do armazém, da torreta e do C4; sem ele, F faz o que já fazia", () => {
    const warehouse = { warehouse: { near: true } as PlayerView["warehouse"] };
    const heal = { healHint: { username: "Ana" } };
    expect(fKeyAction(viewWith({ ...heal, shopNear: true }))).toBe("heal");
    expect(fKeyAction(viewWith({ ...heal, ...warehouse }))).toBe("heal");
    expect(fKeyAction(viewWith({ ...heal, turretReload: { amount: 50, affordable: true } as PlayerView["turretReload"], plantedCharges: 2 }))).toBe("heal");
    expect(fKeyAction(viewWith({ shopNear: true }))).toBe("shop");
    expect(fKeyAction(viewWith(warehouse))).toBe("warehouse");
    expect(fKeyAction(viewWith({ ...warehouse, plantedCharges: 1 }))).toBe("server");
    expect(fKeyAction(viewWith({ shopNear: true, turretReload: { amount: 50, affordable: true } as PlayerView["turretReload"] }))).toBe("server");
    expect(fKeyAction(viewWith({}))).toBe("server");
    expect(fKeyAction(null)).toBe("server");
  });

  it("@spec:AC-414 sem convite de cura, o convite da loja e do armazém continua aparecendo", () => {
    render(<InteractHint view={viewWith({ shopNear: true })} />);
    expect(screen.getByRole("status").textContent).toBe("F: abrir a loja");
  });

  it("@spec:AC-415 as bolhas verdes tocam 8 quadros por 1 segundo depois de cada cura", () => {
    expect(HEAL_BUBBLES_MS).toBe(1000);
    expect(SHEETS.bolhasCura.animations["bolhas-cura"]).toHaveLength(8);
    expect(healBubbleFrame(0)).toBe("bolhas-cura-0");
    expect(healBubbleFrame(600)).toBe("bolhas-cura-7");
    expect(healBubbleFrame(700)).toBe("bolhas-cura-0");
    expect(healBubbleFrame(999)).not.toBeNull();
    expect(healBubbleFrame(1000)).toBeNull();
    expect(healBubbleFrame(-1)).toBeNull();
    for (let n = 0; n < 8; n++) expect(SHEETS.bolhasCura.frames[`bolhas-cura-${n}`]).toMatchObject({ w: 16, h: 24 });
  });
});
