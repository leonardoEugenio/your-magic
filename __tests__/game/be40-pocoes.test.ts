import { SHOP_ITEMS, buyItem } from "@/app/game/shop";
import { attack, selectSlot, spawnPlayer } from "@/app/game/cave";
import { healAlly, healHintView, stepPotions } from "@/app/game/potion";
import { damagePlayer } from "@/app/game/health";
import { dropHeldItem } from "@/app/game/ground-items";
import { buildView } from "@/app/game/vision";
import { weaponWait } from "@/app/game/weapon-wait";
import { itemsOfTab, SHOP_TABS } from "@/app/lib/shop-tabs";
import { NOTICE_INFO } from "@/app/lib/notice-info";
import { SOUND_CATALOG } from "@/app/lib/sound-catalog";
import { clientMessageSchema } from "@/app/lib/room-messages";
import { SLOT_COUNT, type Cave, type CaveMap, type CavePlayer, type CellChar, type House } from "@/app/types/cave";
import type { ShopItemId } from "@/app/types/shop";
import { caveWithoutHouses, place } from "@/test-utils/cave-fixture";

// Poções de vida (be40): loja, beber com o clique, curar o aliado com F, bolhas e som.

function openMap(): CaveMap {
  const width = 20;
  const height = 12;
  const cells: CellChar[] = [];
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) cells.push(x === 0 || y === 0 || x === width - 1 || y === height - 1 ? "X" : ".");
  }
  const flags = { vermelho: { x: 2, y: 2 }, azul: { x: 17, y: 9 } };
  cells[2 * width + 2] = "r";
  cells[9 * width + 17] = "b";
  return { width, height, cells, flags };
}

function setup() {
  const cave = caveWithoutHouses(openMap());
  const red = spawnPlayer(cave, "red", "merlin", "vermelho");
  const ana = spawnPlayer(cave, "ana", "Ana", "vermelho");
  const blue = spawnPlayer(cave, "blue", "morgana", "azul");
  place(red, 8, 5);
  place(ana, 9, 5);
  place(blue, 8, 9);
  return { cave, red, ana, blue };
}

// Compra junto à loja da própria casa: o cenário não tem casas, então a loja do time é posta
// colada no jogador só durante a compra.
function buyAtShop(cave: Cave, player: CavePlayer, id: ShopItemId) {
  cave.houses.push({ team: player.team, shop: { ...player.exact } } as House);
  const result = buyItem(cave, player.id, id);
  cave.houses.pop();
  return result;
}

// Compra a poção (com saldo exato) e deixa ela na mão.
function givePotion(cave: Cave, player: CavePlayer, id: ShopItemId) {
  const potion = SHOP_ITEMS.find((item) => item.id === id)!;
  player.points = potion.weapon.price;
  expect(buyAtShop(cave, player, id)).toBe("bought");
  return player.slots[player.selectedSlot]!;
}

const soundsOf = (cave: Cave, key: string) => (cave.sounds ?? []).filter((sound) => sound.key === key);

describe("poções de vida na loja (be40)", () => {
  it("@spec:AC-405 a aba Poções vende a Pequena (10, cura 25), a Média (20, 50) e a Grande (30, 100), com 800 ms e ganhos 0", () => {
    expect(SHOP_TABS.find((tab) => tab.id === "pocao")?.label).toBe("Poções");
    const potions = itemsOfTab(SHOP_ITEMS, "pocao");
    expect(potions.map((item) => [item.id, item.weapon.name, item.weapon.price, item.weapon.potion])).toEqual([
      ["pocao-vida-pequena", "Poção de Vida Pequena", 10, { health: 25, applyMs: 800, speedGain: 0, damageGain: 0 }],
      ["pocao-vida-media", "Poção de Vida Média", 20, { health: 50, applyMs: 800, speedGain: 0, damageGain: 0 }],
      ["pocao-vida-grande", "Poção de Vida Grande", 30, { health: 100, applyMs: 800, speedGain: 0, damageGain: 0 }],
    ]);
    for (const potion of potions) {
      expect(potion.weapon.description).toContain(`Cura ${potion.weapon.potion!.health} de vida em 800 ms`);
      expect(potion.weapon.description).toContain("velocidade 0 e de dano 0");
    }
  });

  it("@spec:AC-406 comprar põe a poção no primeiro espaço livre e cobra os materiais; sem saldo, recusa", () => {
    const { cave, red } = setup();
    red.points = 19;
    expect(buyAtShop(cave, red, "pocao-vida-media")).toBe("no-matter");
    expect(red.points).toBe(19);
    expect(red.slots.filter((slot) => slot?.weapon.potion)).toHaveLength(0);
    red.points = 25;
    expect(buyAtShop(cave, red, "pocao-vida-media")).toBe("bought");
    expect(red.points).toBe(5);
    expect(red.slots[red.selectedSlot]?.weapon.name).toBe("Poção de Vida Média");
  });
});

describe("beber a poção com o clique (be40)", () => {
  it("@spec:AC-408 o clique cura depois de 800 ms, gasta a poção e não passa do máximo", () => {
    const { cave, red } = setup();
    const slotIndex = (givePotion(cave, red, "pocao-vida-media"), red.selectedSlot);
    red.health = 40;
    expect(attack(cave, "red", 1000)).toBe("healing");
    stepPotions(cave, 1799);
    expect(red.health).toBe(40);
    stepPotions(cave, 1800);
    expect(red.health).toBe(90);
    expect(red.slots[slotIndex]).toBeNull();

    givePotion(cave, red, "pocao-vida-grande");
    red.health = 80;
    attack(cave, "red", 5000);
    stepPotions(cave, 5800);
    expect(red.health).toBe(100);
  });

  it("@spec:AC-409 com a vida cheia o clique não gasta nada e avisa 'Sua vida já está cheia'", () => {
    const { cave, red } = setup();
    const slot = givePotion(cave, red, "pocao-vida-pequena");
    expect(attack(cave, "red", 1000)).toBe("health-full");
    stepPotions(cave, 3000);
    expect(red.slots[red.selectedSlot]).toBe(slot);
    expect(cave.notices).toContainEqual({ code: "HEALTH_FULL", playerId: "red" });
    expect(NOTICE_INFO.HEALTH_FULL.message).toBe("Sua vida já está cheia.");
  });

  it("@spec:AC-410 trocar de item, soltar ou morrer antes dos 800 ms cancela a cura", () => {
    // Trocar de item: a poção continua no espaço dela.
    const { cave, red, blue } = setup();
    const slot = givePotion(cave, red, "pocao-vida-pequena");
    const potionIndex = red.selectedSlot;
    red.health = 50;
    attack(cave, "red", 1000);
    // Outro atalho (a barra nasce vazia: a poção comprada pode estar no atalho 0).
    selectSlot(cave, "red", (potionIndex + 1) % SLOT_COUNT);
    stepPotions(cave, 1900);
    expect(red.health).toBe(50);
    expect(red.slots[potionIndex]).toBe(slot);

    // Soltar (G): não cura.
    selectSlot(cave, "red", potionIndex);
    attack(cave, "red", 3000);
    expect(dropHeldItem(cave, red, 3100)).toBe(true);
    stepPotions(cave, 4000);
    expect(red.health).toBe(50);

    // Morrer: não cura.
    givePotion(cave, red, "pocao-vida-pequena");
    attack(cave, "red", 6000);
    damagePlayer(cave, blue, red, 100, { how: "weapon", weapon: "Soco" });
    stepPotions(cave, 7000);
    expect(red.health).toBe(0);
    expect(red.healing).toBeUndefined();
  });
});

describe("curar o aliado com F (be40)", () => {
  it("@spec:AC-412 o convite aparece com poção na mão e aliado ferido colado; some longe, de vida cheia, morto, inimigo ou sem poção", () => {
    const { cave, red, ana, blue } = setup();
    ana.health = 30;
    expect(healHintView(cave, red)).toBeUndefined(); // sem poção
    givePotion(cave, red, "pocao-vida-pequena");
    expect(healHintView(cave, red)).toEqual({ username: "Ana" });
    expect(buildView(cave, "red")?.healHint).toEqual({ username: "Ana" });
    place(ana, 10, 6); // a 2 células
    expect(healHintView(cave, red)).toBeUndefined();
    place(ana, 9, 6); // diagonal
    expect(healHintView(cave, red)).toEqual({ username: "Ana" });
    ana.health = 100;
    expect(healHintView(cave, red)).toBeUndefined();
    ana.health = 30;
    ana.dead = { cause: { how: "c4" }, until: Infinity };
    expect(healHintView(cave, red)).toBeUndefined();
    ana.dead = undefined;
    ana.floor = 1;
    expect(healHintView(cave, red)).toBeUndefined();
    ana.floor = 0;
    // Inimigo ferido colado não ganha convite.
    place(ana, 15, 9);
    place(blue, 9, 5);
    blue.health = 20;
    expect(healHintView(cave, red)).toBeUndefined();
  });

  it("@spec:AC-413 F cura o aliado depois de 800 ms e gasta a poção; se ele se afastar, cancela", () => {
    const { cave, red, ana } = setup();
    const slot = givePotion(cave, red, "pocao-vida-pequena");
    const potionIndex = red.selectedSlot;
    ana.health = 30;
    expect(clientMessageSchema.safeParse({ type: "healAlly" }).success).toBe(true);
    expect(healAlly(cave, red, 1000)).toBe("started");
    stepPotions(cave, 1500);
    expect(ana.health).toBe(30);
    stepPotions(cave, 1800);
    expect(ana.health).toBe(55);
    expect(red.slots[potionIndex]).toBeNull();

    // Afastou antes do fim: cancela e a poção fica.
    const second = givePotion(cave, red, "pocao-vida-pequena");
    healAlly(cave, red, 3000);
    place(ana, 12, 5);
    stepPotions(cave, 3800);
    expect(ana.health).toBe(55);
    expect(red.slots[red.selectedSlot]).toBe(second);
    expect(slot).not.toBe(second);
  });
});

describe("som e anel da cura (be40)", () => {
  it("@spec:AC-416 a cura toca a lata de refrigerante na posição de quem foi curado, ouvida até 6 células", () => {
    const { cave, red, ana } = setup();
    givePotion(cave, red, "pocao-vida-pequena");
    ana.health = 30;
    cave.sounds = [];
    healAlly(cave, red, 1000);
    stepPotions(cave, 1800);
    expect(soundsOf(cave, "cura-refrigerante").map((sound) => sound.position)).toEqual([ana.exact]);
    expect(SOUND_CATALOG["cura-refrigerante"].profile.range).toBe(6);
    expect(ana.heals).toBe(1);
  });

  it("@spec:AC-411 aplicando a poção, a espera da mão mostra os 800 ms indo de cheio a vazio", () => {
    const { cave, red } = setup();
    givePotion(cave, red, "pocao-vida-pequena");
    red.health = 10;
    attack(cave, "red", 1000);
    expect(weaponWait(red, 1000)).toEqual({ remainingMs: 800, totalMs: 800 });
    expect(weaponWait(red, 1600)).toEqual({ remainingMs: 200, totalMs: 800 });
  });
});
