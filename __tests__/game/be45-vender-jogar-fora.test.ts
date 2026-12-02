/** @jest-environment node */
import type { WebSocket } from "ws";
import { addForgedWeapon } from "@/app/game/forge";
import { discardItem, GROUND_ITEM_REPICK_MS, stepGroundItems } from "@/app/game/ground-items";
import { buyItem, sellItem } from "@/app/game/shop";
import { drainSounds } from "@/app/game/sound";
import { spawnPlayer } from "@/app/game/cave";
import { buildView } from "@/app/game/vision";
import { normalizeWeapon } from "@/app/game/weapon";
import { punchValues } from "@/app/lib/weapon-schema";
import { SELL_ERROR_MESSAGES } from "@/app/lib/room-messages";
import { handleGameMessage, type Game } from "@/app/services/game-messages";
import type { CaveSession } from "@/app/services/cave-session";
import type { Cave, House } from "@/app/types/cave";
import type { Team } from "@/app/types/room";
import type { Weapon } from "@/app/types/weapon";
import { place, setup } from "@/test-utils/cave-fixture";

// Casa mínima de um time só com a loja em `shop` (o resto não importa para a venda).
function house(team: Team, shop: { x: number; y: number }): House {
  return { team, x: shop.x - 2, y: shop.y - 2, size: 5, door: { x: shop.x, y: shop.y + 2 }, stairs: { x: shop.x - 1, y: shop.y }, shop };
}

// p1 (vermelho) em (4,3), colado na loja da própria casa em (5,3).
function nearShop() {
  const ctx = setup();
  ctx.cave.houses = [house("vermelho", { x: 5, y: 3 })];
  place(ctx.p1, 4, 3);
  ctx.p1.aimAngle = 0;
  return ctx;
}

function forgedSword() {
  return { ...normalizeWeapon({ ...punchValues(), name: "Lâmina de Fogo", damage: 2 }), price: 4 } as Weapon;
}

function fakeSocket() {
  const sent: unknown[] = [];
  const socket = { readyState: 1, send: (raw: string) => sent.push(JSON.parse(raw)) } as unknown as WebSocket;
  return { socket, sent };
}

// A sessão só com o que a rota de venda usa.
function gameWith(cave: Partial<CaveSession>): { game: Game; viewsNow: jest.Mock } {
  const viewsNow = jest.fn();
  const session = { isDead: () => false, cheatTick: () => {}, ...cave } as unknown as CaveSession;
  return { game: { cave: session, views: { now: viewsNow, soon: jest.fn() } as unknown as Game["views"], aimPending: false }, viewsNow };
}

describe("be45 — vender um espaço do inventário", () => {
  it("@spec:AC-457 vender a Espada comprada esvazia o espaço, devolve metade do preço e toca a moeda só para quem vendeu", () => {
    const { cave, p1 } = nearShop();
    p1.points = 8;
    p1.industrial = 5; // be48: a Espada custa também 5 de material industrial
    expect(buyItem(cave, "p1", "espada")).toBe("bought");
    expect(p1.slots[0]?.shopId).toBe("espada");
    drainSounds(cave);

    expect(sellItem(cave, p1, { area: "barra", index: 0 })).toBe("sold");
    expect(p1.slots[0]).toBeNull();
    expect(p1.points).toBe(4);
    expect(p1.industrial).toBe(2);
    expect(drainSounds(cave)).toEqual([expect.objectContaining({ key: "moeda-compra", listenerId: "p1" })]);
  });

  it("@spec:AC-457 materiais e industrial voltam pela metade, arredondados para baixo (C4: 20 e 5 → 10 e 2), da mochila e da armadura também", () => {
    const { cave, p1 } = nearShop();
    p1.points = 20;
    p1.industrial = 5;
    buyItem(cave, "p1", "c4");
    p1.backpack[0] = p1.slots[0];
    p1.slots[0] = null;

    expect(sellItem(cave, p1, { area: "mochila", index: 0 })).toBe("sold");
    expect(p1.backpack[0]).toBeNull();
    expect(p1.points).toBe(10);
    expect(p1.industrial).toBe(2);

    p1.points = 100;
    expect(buyItem(cave, "p1", "armadura-leve")).toBe("bought");
    const price = p1.armor!.weapon.price;
    expect(p1.armor?.shopId).toBe("armadura-leve");
    expect(sellItem(cave, p1, { area: "armadura", index: 0 })).toBe("sold");
    expect(p1.armor).toBeNull();
    expect(p1.points).toBe(100 - price + Math.floor(price / 2));
  });

  it("@spec:AC-457 a view leva o valor de venda de cada item da loja e canSell perto da própria loja", () => {
    const { cave, p1 } = nearShop();
    p1.points = 20;
    p1.industrial = 5;
    buyItem(cave, "p1", "c4");
    addForgedWeapon(cave, "p1", forgedSword());

    const view = buildView(cave, "p1", 0);
    expect(view.canSell).toBe(true);
    expect(view.slotDetails[0]?.sellValue).toEqual({ matter: 10, industrial: 2 });
    expect(view.slotDetails[1]?.sellValue).toBeUndefined();

    place(p1, 13, 3);
    expect(buildView(cave, "p1", 0).canSell).toBeUndefined();
  });

  it("@spec:AC-458 longe da própria loja (ou perto da loja do outro time) nada muda", () => {
    const { cave, p1 } = nearShop();
    p1.points = 8;
    p1.industrial = 5;
    buyItem(cave, "p1", "espada");
    const sword = p1.slots[0];
    drainSounds(cave);

    place(p1, 13, 3);
    expect(sellItem(cave, p1, { area: "barra", index: 0 })).toBe("far");
    cave.houses.push(house("azul", { x: 14, y: 3 }));
    expect(sellItem(cave, p1, { area: "barra", index: 0 })).toBe("far");

    expect(p1.slots[0]).toBe(sword);
    expect(p1.points).toBe(0);
    expect(drainSounds(cave)).toEqual([]);
  });

  it("@spec:AC-458 a tela avisa \"Só dá para vender na loja da sua casa (chegue perto dela)\"", () => {
    const { socket, sent } = fakeSocket();
    const { game, viewsNow } = gameWith({ sellItem: () => "far" });
    handleGameMessage(game, socket, "p1", { type: "sellItem", from: { area: "barra", index: 0 } });
    expect(sent).toEqual([{ type: "error", code: "VENDA_LONGE", message: "Só dá para vender na loja da sua casa (chegue perto dela)" }]);
    expect(SELL_ERROR_MESSAGES.VENDA_LONGE).toBe("Só dá para vender na loja da sua casa (chegue perto dela)");
    expect(viewsNow).not.toHaveBeenCalled();
  });

  it("@spec:AC-459 arma criada pela IA não se vende, mesmo perto da própria loja", () => {
    const { cave, p1 } = nearShop();
    p1.points = 4;
    addForgedWeapon(cave, "p1", forgedSword());
    const forged = p1.slots[0];
    expect(forged?.shopId).toBeUndefined();

    expect(sellItem(cave, p1, { area: "barra", index: 0 })).toBe("not-sellable");
    expect(p1.slots[0]).toBe(forged);
    expect(p1.points).toBe(0);
  });

  it("@spec:AC-459 a tela avisa \"Arma criada pela IA não pode ser vendida: jogue fora\"", () => {
    const { socket, sent } = fakeSocket();
    const { game } = gameWith({ sellItem: () => "not-sellable" });
    handleGameMessage(game, socket, "p1", { type: "sellItem", from: { area: "barra", index: 0 } });
    expect(sent).toEqual([{ type: "error", code: "NAO_VENDE", message: "Arma criada pela IA não pode ser vendida: jogue fora" }]);
  });
});

describe("be45 — jogar fora um espaço do inventário", () => {
  function withSword() {
    const ctx = nearShop();
    ctx.p1.points = 8;
    ctx.p1.industrial = 5;
    buyItem(ctx.cave, "p1", "espada");
    return ctx;
  }

  it("@spec:AC-462 jogar fora da mochila larga o item no chão à frente; quem largou só pega depois de 1 s, outro pega na hora", () => {
    const { cave, p1 } = withSword();
    p1.backpack[3] = p1.slots[0];
    p1.slots[0] = null;
    const sword = p1.backpack[3];

    expect(discardItem(cave, p1, { area: "mochila", index: 3 }, 1000)).toBe(true);
    expect(p1.backpack[3]).toBeNull();
    expect(cave.groundItems).toEqual([expect.objectContaining({ slot: sword, dropperId: "p1", pickableAt: 1000 + GROUND_ITEM_REPICK_MS })]);
    expect(cave.groundItems[0].at.x).toBeGreaterThan(p1.exact.x);

    stepGroundItems(cave, 1500);
    expect(cave.groundItems).toHaveLength(1);
    stepGroundItems(cave, 1000 + GROUND_ITEM_REPICK_MS);
    expect(cave.groundItems).toHaveLength(0);
    expect(p1.slots[0]).toBe(sword);

    // Outro jogador pega na hora.
    discardItem(cave, p1, { area: "barra", index: 0 }, 5000);
    const p2 = spawnPlayer(cave, "p2", "morgana", "vermelho");
    place(p2, cave.groundItems[0].at.x, cave.groundItems[0].at.y);
    stepGroundItems(cave, 5001);
    expect(cave.groundItems).toHaveLength(0);
    expect(p2.slots).toContain(sword);
  });

  it("@spec:AC-462 jogar fora a arma da mão deixa o atalho vazio (vale o soco) e jogar fora a armadura a tira", () => {
    const { cave, p1 } = withSword();
    expect(p1.selectedSlot).toBe(0);
    p1.aiming = true;
    expect(discardItem(cave, p1, { area: "barra", index: 0 }, 1000)).toBe(true);
    expect(p1.slots[0]).toBeNull();
    expect(p1.aiming).toBe(false);

    p1.points = 100;
    buyItem(cave, "p1", "armadura-leve");
    expect(discardItem(cave, p1, { area: "armadura", index: 0 }, 2000)).toBe(true);
    expect(p1.armor).toBeNull();
    expect(cave.groundItems).toHaveLength(2);
  });

  it("@spec:AC-462 espaço vazio não larga nada", () => {
    const { cave, p1 } = nearShop();
    expect(discardItem(cave, p1, { area: "mochila", index: 0 }, 1000)).toBe(false);
    expect(cave.groundItems).toEqual([]);
  });

  it("@spec:AC-463 com a bandeira, no telhado ou com a partida encerrada nada muda", () => {
    const cases: ((cave: Cave, p1: ReturnType<typeof setup>["p1"]) => void)[] = [
      (_cave, p1) => (p1.carrying = "azul"),
      (_cave, p1) => (p1.floor = 1),
      (cave) => (cave.winner = { team: "azul", scorer: "x", at: 0, position: { x: 0, y: 0 } }),
    ];
    for (const lock of cases) {
      const { cave, p1 } = withSword();
      p1.backpack[0] = { ...p1.slots[0]! };
      const sword = p1.slots[0];
      lock(cave, p1);
      expect(discardItem(cave, p1, { area: "barra", index: 0 }, 1000)).toBe(false);
      expect(discardItem(cave, p1, { area: "mochila", index: 0 }, 1000)).toBe(false);
      expect(p1.slots[0]).toBe(sword);
      expect(p1.backpack[0]).not.toBeNull();
      expect(cave.groundItems).toEqual([]);
    }
  });

  it("@spec:AC-462 a mensagem discardItem pede para largar e atualiza a view", () => {
    const { socket } = fakeSocket();
    const discard = jest.fn(() => true);
    const { game, viewsNow } = gameWith({ discardItem: discard });
    handleGameMessage(game, socket, "p1", { type: "discardItem", from: { area: "mochila", index: 2 } });
    expect(discard).toHaveBeenCalledWith("p1", { area: "mochila", index: 2 });
    expect(viewsNow).toHaveBeenCalled();
  });
});
