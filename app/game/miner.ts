import { payReward } from "@/app/game/miner-reward";
import { dockPoint, MINER_SIZE } from "@/app/game/scrap-yard";
import { emitSound } from "@/app/game/sound";
import { SOUND_CATALOG } from "@/app/lib/sound-catalog";
import type { Cave, CavePlayer, Miner, MinerHum, MinerView } from "@/app/types/cave";
import type { Team } from "@/app/types/room";
import type { NoticeCode } from "@/app/types/notice";

// A mineradora (be19) com bateria liga o evento de permanência (be51): o time de quem encaixou
// disputa o círculo em volta dela por BATTERY_MS. No fim, REWARD é dividido pelo tempo que
// cada jogador passou no círculo (be63, miner-reward.ts); o inimigo só recebe se
// termina com mais gente nele que o time da bateria. Com o círculo vazio há GRACE_MS para alguém entrar, senão a
// missão é perdida (a bateria já foi gasta). Lógica pura, sem React.

export const BATTERY_MS = 30_000;
export const GRACE_MS = 3_000;
// Balanceamento geral: 100 + 200 → 50 + 120 (a bateria rendia 5× o que custa).
export { ENEMY_PENALTY, REWARD } from "@/app/game/miner-reward";
// Raio do círculo do evento, em células, a partir do meio da mineradora (cabe no ferro-velho 8 × 8).
export const CIRCLE_RADIUS = 4;
// A máquina trabalhando clica a cada PRODUCE_MS (só som).
export const PRODUCE_MS = 5_000;
// be63: depois de uma extração (cumprida ou perdida), quanto esperar para encaixar outra bateria.
export const RELOAD_MS = 10_000;
// Até onde o jogador alcança o encaixe da bateria, em células.
export const DOCK_REACH = 1.6;

const enemyOf = (team: Team): Team => (team === "vermelho" ? "azul" : "vermelho");

// Quanto falta para a bateria acabar, arredondado para cima no segundo. A tela conta
// sozinha entre uma view e outra; ao milissegundo, a view mudaria a cada tick e o
// servidor mandaria uma view nova para todos, o tempo todo (pico de CPU no Fly).
export const remainingSeconds = (endsAt: number, now: number) => Math.ceil(Math.max(0, endsAt - now) / 1000) * 1000;

// O meio da mineradora 2 × 2: o centro do círculo. Como em `exact`, o número inteiro é o meio da
// célula (o mesmo jeito do `dockPoint`).
export const circleCenter = (miner: Miner) => ({ x: miner.position.x + (MINER_SIZE - 1) / 2, y: miner.position.y + (MINER_SIZE - 1) / 2 });

// Conta como dentro do círculo: vivo, no chão e com o meio do boneco a até CIRCLE_RADIUS do centro.
export function inCircle(miner: Miner, player: CavePlayer): boolean {
  if (player.dead || player.floor !== 0) return false;
  const center = circleCenter(miner);
  return Math.hypot(player.exact.x - center.x, player.exact.y - center.y) <= CIRCLE_RADIUS;
}

export type PlaceResult = "placed" | "far" | "busy" | "reloading" | "no-miner";

const FAILURE_NOTICE: Record<Exclude<PlaceResult, "placed">, NoticeCode> = {
  far: "BATTERY_FAR",
  busy: "BATTERY_BUSY",
  reloading: "BATTERY_RELOADING",
  "no-miner": "BATTERY_NO_MINER",
};

// Encaixa a bateria que o jogador tem na mão. Liga o evento com ele no controle, avisa os
// dois times (o inimigo ouve o alarme, sem saber onde) e a bateria some do inventário.
export function placeBattery(cave: Cave, player: CavePlayer, now: number): PlaceResult {
  const miner = cave.miner;
  let result: PlaceResult = "placed";
  if (!miner) result = "no-miner";
  else if (miner.battery) result = "busy";
  else if (miner.readyAt !== undefined && now < miner.readyAt) result = "reloading";
  else {
    const dock = dockPoint(miner.position);
    if (Math.hypot(player.exact.x - dock.x, player.exact.y - dock.y) > DOCK_REACH) result = "far";
  }
  if (result !== "placed" || !miner) {
    if (result !== "placed") cave.notices.push({ code: FAILURE_NOTICE[result], playerId: player.id });
    return result;
  }
  miner.battery = { team: player.team, ownerId: player.id, startedAt: now, endsAt: now + BATTERY_MS, time: new Map() };
  miner.nextAt = now + PRODUCE_MS;
  miner.humming = false;
  // be34: a partida com alarme, ouvida até 50 células.
  emitSound(cave, "mineradora-liga", miner.position);
  cave.notices.push({ code: "MINER_ON_OWN", team: player.team }, { code: "MINER_ON_ENEMY", team: enemyOf(player.team) });
  return "placed";
}

function switchOff(miner: Miner, now: number) {
  miner.readyAt = now + RELOAD_MS;
  miner.battery = null;
  miner.humming = false;
}

// Um tick do jogo: o tempo de cada um no círculo, o prazo de 3 s, o fim do evento e o som.
// Devolve true se algo mudou (a tela precisa de uma view nova).
export function stepMiner(cave: Cave, now: number): boolean {
  const miner = cave.miner;
  if (!miner) return false;
  const previousTick = miner.lastTick;
  miner.lastTick = now;

  const battery = miner.battery;
  if (!battery) {
    if (miner.readyAt === undefined || now < miner.readyAt) return false;
    delete miner.readyAt;
    return true; // a contagem some da tela
  }
  // Conta o tempo deste tick só dentro do evento (do encaixe até o fim dos 30 s).
  const elapsed = Math.max(0, Math.min(now, battery.endsAt) - Math.max(previousTick, battery.startedAt));
  let allies = 0;
  let enemies = 0;
  for (const player of cave.players.values()) {
    if (!inCircle(miner, player)) continue;
    battery.time.set(player.id, (battery.time.get(player.id) ?? 0) + elapsed);
    if (player.team === battery.team) allies++;
    else enemies++;
  }

  const anyoneInside = allies + enemies > 0;
  let changed = false;
  if (anyoneInside && battery.graceUntil !== undefined) {
    delete battery.graceUntil;
    changed = true;
  }
  if (!anyoneInside && battery.graceUntil === undefined) {
    battery.graceUntil = now + GRACE_MS;
    changed = true;
  }
  if (!anyoneInside && (now >= (battery.graceUntil ?? Infinity) || now >= battery.endsAt)) {
    switchOff(miner, now);
    cave.notices.push({ code: "MINER_LOST", team: battery.team });
    return true;
  }
  if (anyoneInside && now >= battery.endsAt) {
    payReward(cave, battery, allies > 0, enemies > allies);
    switchOff(miner, now);
    return true;
  }
  // be34: o zumbido começa agora: as views precisam levá-lo.
  if (!miner.humming && now >= battery.startedAt + MINER_HUM_DELAY_MS) {
    miner.humming = true;
    changed = true;
  }
  // be29: o clique da máquina trabalhando (um só, mesmo se o servidor atrasou).
  if (now >= miner.nextAt) {
    while (now >= miner.nextAt) miner.nextAt += PRODUCE_MS;
    emitSound(cave, "clique-mineradora", miner.position);
  }
  return changed;
}

// be34: o zumbido começa quando termina o som de partida (mineradora-liga, ~1,1 s).
export const MINER_HUM_DELAY_MS = 1100;

// Onde está o zumbido da mineradora ligada para `player` (posição relativa, em células), ou nada:
// sem bateria, antes do fim do som de partida ou além do alcance do som.
export function minerHumFor(cave: Cave, player: CavePlayer, now: number): MinerHum | undefined {
  const battery = cave.miner?.battery;
  if (!cave.miner || !battery || now >= battery.endsAt) return undefined;
  if (now < battery.startedAt + MINER_HUM_DELAY_MS) return undefined;
  const dx = cave.miner.position.x - player.exact.x;
  const dy = cave.miner.position.y - player.exact.y;
  if (Math.hypot(dx, dy) >= SOUND_CATALOG["mineradora-ligada"].profile.range) return undefined;
  return { dx: Math.round(dx * 100) / 100, dy: Math.round(dy * 100) / 100 };
}

// O que a tela recebe: a posição e a área, se alguma célula da área está à
// vista (ou no cheat "ver tudo"); e se está ligada, por quanto tempo e o círculo do evento.
export function minerView(cave: Cave, sightRows: string[], reveal: boolean): MinerView | undefined {
  const { miner } = cave;
  const yard = cave.map.yard;
  if (!miner || !yard) return undefined;
  let seen = reveal;
  for (let y = yard.y; !seen && y < yard.y + yard.h; y++) {
    for (let x = yard.x; x < yard.x + yard.w; x++) {
      if (sightRows[y]?.[x] !== undefined && sightRows[y][x] !== " ") {
        seen = true;
        break;
      }
    }
  }
  if (!seen) return undefined;
  const remaining = miner.battery ? remainingSeconds(miner.battery.endsAt, miner.lastTick) : 0;
  const view: MinerView = { x: miner.position.x, y: miner.position.y, area: yard, on: miner.battery !== null, remainingMs: remaining };
  if (!miner.battery) return view;
  return { ...view, circle: { ...circleCenter(miner), radius: CIRCLE_RADIUS }, ...(miner.battery.graceUntil !== undefined && { grace: true }) };
}

// be63: quanto falta para a mineradora aceitar outra bateria (vai para todo mundo).
export function minerReload(cave: Cave): { remainingMs: number; totalMs: number } | undefined {
  const miner = cave.miner;
  if (miner?.readyAt === undefined) return undefined;
  return { remainingMs: remainingSeconds(miner.readyAt, miner.lastTick), totalMs: RELOAD_MS };
}

// be51: o contador para voltar ao círculo, só para o time da bateria e só durante o prazo.
export function minerGrace(cave: Cave, team: Team): { remainingMs: number; totalMs: number } | undefined {
  const battery = cave.miner?.battery;
  if (!battery || battery.team !== team || battery.graceUntil === undefined) return undefined;
  return { remainingMs: remainingSeconds(battery.graceUntil, cave.miner!.lastTick), totalMs: GRACE_MS };
}

// Mineradora ligada: de que time é a bateria e quanto falta para ela desligar. Vai para
// todo mundo (o aviso no alto da tela mostra a contagem até para o time inimigo).
export function minerTimer(cave: Cave, now: number): { team: Team; remainingMs: number; totalMs: number } | undefined {
  const battery = cave.miner?.battery;
  if (!battery) return undefined;
  return { team: battery.team, remainingMs: remainingSeconds(battery.endsAt, now), totalMs: BATTERY_MS };
}
