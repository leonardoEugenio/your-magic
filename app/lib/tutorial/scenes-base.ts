import { BASE_BUILDINGS, buildingSpot, HEALING_STATION, repair } from "@/app/game/base-buildings";
import { dockBattery } from "@/app/game/battery-dock";
import { BATTERY_MS, REWARD } from "@/app/game/miner";
import { dockPoint } from "@/app/game/scrap-yard";
import { build } from "@/app/game/structures";
import { newWarehouse } from "@/app/game/warehouse";
import { hit, run, seconds, walk, type Scene } from "@/app/lib/tutorial/script";
import type { World } from "@/app/lib/tutorial/world";
import type { BaseBuildingId } from "@/app/types/base-building";
import { STRUCTURES, TEAM_LIMITS, type BuildableType } from "@/app/types/structure";

// Para construir: a base do time passa a ser o meio da cena, com um armazém cheio.
function baseHere(w: World) {
  w.place("eu", "vermelho", -1, 1);
  w.cave.map.flags.vermelho = w.at(-4, 2);
  const stock = newWarehouse(w.at(-3, 1));
  stock.points = 999;
  stock.industrial = 999;
  stock.ammoStock.media = 200;
  w.cave.warehouses.vermelho = stock;
  w.cave.structures.set(stock.at.y * w.cave.map.width + stock.at.x, { type: "armazem", team: "vermelho", health: STRUCTURES.armazem.health, ownerId: "eu" });
}

const put = (w: World, item: BuildableType, dx: number, dy: number) => void build(w.cave, "eu", item, w.at(dx, dy).x, w.at(dx, dy).y);
const wall = (w: World) => {
  put(w, "muro", 1, 0);
  put(w, "portao", 1, 1);
  put(w, "muro", 1, 2);
};

// be61: o conserto é na casa de verdade: o boneco começa colado na construção, com o que ela pede no bolso.
// `dy`: de que lado dela ele fica (dentro do cômodo).
function besideBuilding(w: World, building: BaseBuildingId, dy: number) {
  const house = w.cave.houses.find((candidate) => candidate.team === "vermelho")!;
  const spot = buildingSpot(house, building);
  const me = w.player("eu");
  me.position = { x: spot.x, y: spot.y + dy };
  me.exact = { x: spot.x, y: spot.y + dy };
  me.points = BASE_BUILDINGS[building].cost.materiais;
  me.industrial = BASE_BUILDINGS[building].cost.industrial;
}

// O armazém da casa ainda quebrado: sai o armazém cheio que os outros passos usam.
function brokenWarehouse(w: World) {
  const { at } = w.cave.warehouses.vermelho!;
  w.cave.structures.delete(at.y * w.cave.map.width + at.x);
  w.cave.warehouses.vermelho = null;
  besideBuilding(w, "armazem", 1);
}

// A estação já consertada e o boneco ferido, para a cura aparecer.
function healing(w: World) {
  besideBuilding(w, "estacao_cura", -1);
  repair(w.cave, w.player("eu"));
  w.player("eu").health = 60;
}

const fix = (at: number) => run(at, (w) => void repair(w.cave, w.player("eu")));
const { armazem, estacao_cura: station } = BASE_BUILDINGS;

export const base: Scene = {
  setup: baseHere,
  steps: [
    { who: "eu", lift: 2.2, say: `O armazém da casa vem quebrado. F conserta (${armazem.cost.materiais} materiais): ele guarda os materiais do time.`, ms: 4000, setup: brokenWarehouse, acts: fix(1800) },
    { who: "eu", say: "Aperte C, escolha a peça e clique onde quer pôr. O custo sai do armazém.", acts: [...run(700, (w) => put(w, "muro", 1, 0)), ...run(1400, (w) => put(w, "portao", 1, 1)), ...run(2100, (w) => put(w, "muro", 1, 2))] },
    { who: "eu", say: "Muro segura todo mundo; no portão só o seu time passa.", setup: wall, acts: [...walk("eu", 1, 0, 500, 1000), ...walk("eu", -1, 0, 1900, 1000)] },
    { who: "eu", say: "A torreta atira sozinha nos inimigos. F recarrega com a munição média do armazém.", ms: 4000, setup: (w) => { wall(w); put(w, "torreta", 2, 2); w.place("Inimigo", "azul", 6, 2); }, acts: walk("Inimigo", -1, 0, 800, 600) },
    { who: "eu", say: `Limite do time: ${TEAM_LIMITS[0].max} muros e portões e ${TEAM_LIMITS[1].max} torretas. Clique direito desmonta.`, setup: wall },
    { who: [-3, 1], say: "Proteja o armazém: se o inimigo quebrar, o time perde o que estava nele e tem que consertar de novo." },
    { who: "eu", say: `No canto de baixo da casa fica a estação de cura. F conserta: ${station.cost.materiais} materiais e ${station.cost.industrial} industriais.`, ms: 4000, setup: (w) => besideBuilding(w, "estacao_cura", -1), acts: fix(1800) },
    { who: "eu", say: `Pronta, cura ${HEALING_STATION.amount} de vida a cada ${seconds(HEALING_STATION.everyMs)} quem está em casa. Levou dano? Ela espera ${seconds(HEALING_STATION.delayAfterDamageMs)}.`, ms: 4500, setup: healing },
  ],
};

const tower = (w: World) => {
  w.place("eu", "vermelho", -2, 0);
  put(w, "torre", 0, 0);
};
const climb = walk("eu", 1, 0, 300, 500);

export const torre: Scene = {
  setup: (w) => { baseHere(w); w.place("eu", "vermelho", -2, 0); },
  steps: [
    { who: "eu", say: "A torre de vigia se ergue pelo C. R gira a entrada antes de colocar.", acts: run(1200, (w) => put(w, "torre", 0, 0)) },
    { who: "eu", say: "Entre pela escada para subir. Só o seu time entra.", setup: tower, acts: walk("eu", 1, 0, 800, 500) },
    { who: "eu", say: "Lá de cima você vê e atira por cima das paredes.", setup: (w) => { tower(w); for (let y = -1; y <= 1; y++) w.block(3, y, "#"); w.place("Inimigo", "azul", 5, 0); w.give("eu", "pistola"); }, acts: [...climb, ...hit("eu", 1400), ...hit("eu", 2200)] },
    { who: "eu", say: "Do chão dá para acertar quem está no alto, mas com metade do dano.", setup: (w) => { tower(w); w.place("Inimigo", "azul", 5, 0); w.give("Inimigo", "pistola"); }, acts: [...climb, ...hit("Inimigo", 1400, 180), ...hit("Inimigo", 2200, 180)] },
  ],
};

const miner = (w: World) => {
  const position = w.at(1, -1);
  for (const [dx, dy] of [[1, -1], [2, -1], [1, 0], [2, 0]]) w.block(dx, dy, "M");
  w.cave.map.miner = position;
  // O ferro-velho em volta: sem ele a máquina não é desenhada.
  w.cave.map.yard = { x: position.x - 3, y: position.y - 3, w: 8, h: 8 };
  w.cave.miner = { position, battery: null, nextAt: 0, lastTick: 0, inside: new Map() };
  const dock = dockPoint(position);
  // À esquerda da máquina, ao alcance do encaixe: o balão não a cobre.
  const me = w.place("eu", "vermelho", 0, 0);
  me.exact = { x: dock.x - 1.5, y: dock.y };
  w.give("eu", "bateria");
};
const plug = (at: number) => run(at, (w, now) => void dockBattery(w.cave, w.player("eu"), now));

export const mineradora: Scene = {
  setup: miner,
  steps: [
    { who: "eu", say: "A mineradora fica no meio do mapa. Compre a bateria na loja e leve até ela." },
    { who: "eu", say: "Aperte F no encaixe para ligar. A bateria é gasta.", acts: plug(2200) },
    { who: "eu", say: `Fique ${seconds(BATTERY_MS)} dentro do círculo azul.`, acts: plug(0) },
    { who: "eu", say: "O outro time recebe um alerta e vai tentar te tirar de lá.", setup: (w) => { w.place("Inimigo", "azul", 6, 1); }, acts: [...plug(0), ...walk("Inimigo", -1, 0, 500, 700)] },
    { who: "eu", say: `No fim, quem estiver no controle leva ${REWARD.industrial} de industrial e ${REWARD.points} materiais.`, acts: plug(0) },
  ],
};
