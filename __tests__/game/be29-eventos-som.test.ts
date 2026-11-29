import { damageWalls } from "@/app/game/area";
import { attack, selectSlot, spawnPlayer } from "@/app/game/cave";
import { addExplosion } from "@/app/game/charge";
import { startDash } from "@/app/game/dash";
import { placeBattery, PRODUCE_MS, stepMiner } from "@/app/game/miner";
import { stepProjectiles } from "@/app/game/projectile";
import { drainSounds, emitSound, soundsHeardBy } from "@/app/game/sound";
import { normalizeWeapon } from "@/app/game/weapon";
import { SOUND_CATALOG } from "@/app/lib/sound-catalog";
import { punchValues } from "@/app/lib/weapon-schema";
import { createCaveSession } from "@/app/services/cave-session";
import { STARTING_PUNCH, type Cave } from "@/app/types/cave";
import type { Weapon } from "@/app/types/weapon";
import { place, setCell, setup } from "@/test-utils/cave-fixture";
import { inNoMansLand } from "@/test-utils/no-mans-land";

// Campo aberto, p1 em (3,3) com uma arma de distância de alcance 10 e o nome dado.
function range(name: string) {
  const ctx = setup();
  for (let y = 2; y <= 6; y++) for (let x = 2; x <= 17; x++) if (ctx.cave.map.cells[y * 20 + x] === "#") setCell(ctx.cave.map, x, y, ".");
  place(ctx.p1, 3, 3);
  const weapon = { ...normalizeWeapon({ ...punchValues(), name, weapon_type: "projetil", damage: 1, max_range: 10, projectile_speed: 10, ammo_capacity: 6, ammo_cost: 1 }), price: 1, playerDamage: 10 } as Weapon;
  ctx.p1.slots[1] = { weapon, progress: 1, ammo: 6 };
  selectSlot(ctx.cave, "p1", 1);
  return ctx;
}

const keys = (cave: Cave) => (cave.sounds ?? []).map((sound) => sound.key);

describe("be29 — o motor registra o som de cada ação", () => {
  it("@spec:AC-290 disparo da Pistola registra tiro; do Arco registra flecha-voo, na posição de quem atirou", () => {
    const pistola = range("Pistola");
    attack(pistola.cave, "p1", 1000, 0);
    expect(pistola.cave.sounds?.[0]).toMatchObject({ key: "tiro", position: { x: 3, y: 3 } });

    const arco = range("Arco");
    attack(arco.cave, "p1", 1000, 0);
    expect(arco.cave.sounds?.[0]).toMatchObject({ key: "flecha-voo", position: { x: 3, y: 3 } });
  });

  it("@spec:AC-290 a flecha que bate em parede ou em jogador registra flecha-acerta; o fim do alcance em campo aberto, não", () => {
    const parede = range("Arco");
    setCell(parede.cave.map, 6, 3, "#");
    attack(parede.cave, "p1", 1000, 0);
    stepProjectiles(parede.cave, 3000);
    expect(keys(parede.cave)).toContain("flecha-acerta");

    const jogador = range("Arco");
    const alvo = spawnPlayer(jogador.cave, "alvo", "alvo", "azul");
    place(alvo, 7, 3);
    attack(jogador.cave, "p1", 1000, 0);
    stepProjectiles(jogador.cave, 3000);
    expect(jogador.cave.sounds?.find((sound) => sound.key === "flecha-acerta")?.position).toEqual({ x: 7, y: 3 });

    const aberto = range("Arco");
    attack(aberto.cave, "p1", 1000, 0);
    stepProjectiles(aberto.cave, 5000);
    expect(keys(aberto.cave)).not.toContain("flecha-acerta");

    const bala = range("Pistola");
    setCell(bala.cave.map, 6, 3, "#");
    attack(bala.cave, "p1", 1000, 0);
    stepProjectiles(bala.cave, 3000);
    expect(keys(bala.cave)).not.toContain("flecha-acerta");
  });

  it("@spec:AC-290 explosão registra bomba; bloco quebrado por golpe ou tiro registra bloco-quebra, o da explosão não", () => {
    const { cave, p1 } = setup();
    addExplosion(cave, { x: 5, y: 5 }, 2, 1000);
    expect(cave.sounds?.[0]).toMatchObject({ key: "bomba", position: { x: 5, y: 5 } });

    const forte = { ...STARTING_PUNCH, damage: 99 } as Weapon;
    setCell(cave.map, 8, 8, "#");
    drainSounds(cave);
    damageWalls(cave, p1, [{ x: 8, y: 8 }], forte);
    expect(cave.sounds?.[0]).toMatchObject({ key: "bloco-quebra", position: { x: 8, y: 8 } });

    setCell(cave.map, 9, 8, "#");
    drainSounds(cave);
    damageWalls(cave, p1, [{ x: 9, y: 8 }], forte, Infinity, true); // explosão do C4
    expect(keys(cave)).toEqual([]);
  });

  it("@spec:AC-290 dash registra dash e a mineradora registra um clique por produção", () => {
    const { cave, p1 } = setup();
    place(p1, 4, 4);
    startDash(cave, p1, STARTING_PUNCH, 0, 1000);
    expect(cave.sounds?.[0]).toMatchObject({ key: "dash", position: { x: 4, y: 4 } });

    const mina = inNoMansLand();
    place(mina.p1, 60, 6);
    mina.p1.slots[1] = { weapon: { ...STARTING_PUNCH, name: "Bateria", battery: true }, progress: 0, ammo: 0 };
    placeBattery(mina.cave, mina.p1, 1000);
    drainSounds(mina.cave);
    stepMiner(mina.cave, 1000 + PRODUCE_MS - 1);
    expect(keys(mina.cave)).toEqual([]);
    stepMiner(mina.cave, 1000 + 3 * PRODUCE_MS); // atrasou: produziu 3, um clique só
    expect(keys(mina.cave)).toEqual(["clique-mineradora"]);
    expect(mina.cave.sounds?.[0].position).toEqual(mina.cave.miner?.position);
  });
});

describe("be29 — cada jogador recebe só o que ouve", () => {
  it("@spec:AC-291 recebe o som a menos que o alcance, com a posição relativa; além do alcance, não", () => {
    const { cave } = setup();
    emitSound(cave, "tiro", { x: 10, y: 10 }); // alcance 14
    emitSound(cave, "dash", { x: 10, y: 10 }); // alcance 6
    const eventos = drainSounds(cave);
    expect(SOUND_CATALOG.tiro.profile.range).toBe(14);

    expect(soundsHeardBy(eventos, { x: 10, y: 10 }).map((sound) => sound.key)).toEqual(["tiro", "dash"]);
    expect(soundsHeardBy(eventos, { x: 2, y: 10 })).toEqual([{ id: eventos[0].id, key: "tiro", dx: 8, dy: 0 }]);
    expect(soundsHeardBy(eventos, { x: 10, y: 24 })).toEqual([]); // 14 células: já não ouve
  });

  it("@spec:AC-291 a fila esvazia depois de lida e a sessão usa a posição de cada jogador", () => {
    const { cave } = setup();
    emitSound(cave, "bomba", { x: 1, y: 1 });
    expect(drainSounds(cave)).toHaveLength(1);
    expect(drainSounds(cave)).toEqual([]);

    const session = createCaveSession({ seed: 42, now: () => 1000, generateWeapon: async () => STARTING_PUNCH });
    session.enter("p1", "merlin", "vermelho");
    const at = session.viewFor("p1")!.selfAt!;
    const eventos = [{ id: 7, key: "bomba" as const, position: { x: at.x + 3, y: at.y - 4 } }];
    expect(session.soundsFor("p1", eventos)).toEqual([{ id: 7, key: "bomba", dx: 3, dy: -4 }]);
    expect(session.soundsFor("ninguem", eventos)).toEqual([]);
    expect(session.drainSounds()).toEqual([]);
  });
});
