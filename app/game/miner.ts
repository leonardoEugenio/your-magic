import { dockPoint, MINER_SIZE } from "@/app/game/scrap-yard";
import { emitSound } from "@/app/game/sound";
import { SOUND_CATALOG } from "@/app/lib/sound-catalog";
import type { Cave, CavePlayer, Miner, MinerHum, MinerView } from "@/app/types/cave";
import type { Team } from "@/app/types/room";
import type { NoticeCode } from "@/app/types/notice";

// A mineradora (be19) com bateria liga o evento de permanência (be51): quem encaixou fica no
// controle e precisa ficar BATTERY_MS no círculo em volta dela. No fim, quem está no controle
// ganha REWARD. Se ele morre ou sai, o controle passa para o aliado que está há mais tempo no
// círculo; sem ninguém do time nele, há GRACE_MS para voltar, senão a missão é perdida (a
// bateria já foi gasta). Lógica pura, sem React.

export const BATTERY_MS = 30_000;
export const GRACE_MS = 3_000;
// Balanceamento geral: 100 + 200 → 50 + 120 (a bateria rendia 5× o que custa).
export const REWARD = { industrial: 50, points: 120 };
// Raio do círculo do evento, em células, a partir do meio da mineradora (cabe no ferro-velho 8 × 8).
export const CIRCLE_RADIUS = 4;
// A máquina trabalhando clica a cada PRODUCE_MS (só som).
export const PRODUCE_MS = 5_000;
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

export type PlaceResult = "placed" | "far" | "busy" | "no-miner";

const FAILURE_NOTICE: Record<Exclude<PlaceResult, "placed">, NoticeCode> = {
  far: "BATTERY_FAR",
  busy: "BATTERY_BUSY",
  "no-miner": "BATTERY_NO_MINER",
};

// Encaixa a bateria que o jogador tem na mão. Liga o evento com ele no controle, avisa os
// dois times (o inimigo ouve o alarme, sem saber onde) e a bateria some do inventário.
export function placeBattery(cave: Cave, player: CavePlayer, now: number): PlaceResult {
  const miner = cave.miner;
  let result: PlaceResult = "placed";
  if (!miner) result = "no-miner";
  else if (miner.battery) result = "busy";
  else {
    const dock = dockPoint(miner.position);
    if (Math.hypot(player.exact.x - dock.x, player.exact.y - dock.y) > DOCK_REACH) result = "far";
  }
  if (result !== "placed" || !miner) {
    if (result !== "placed") cave.notices.push({ code: FAILURE_NOTICE[result], playerId: player.id });
    return result;
  }
  miner.battery = { team: player.team, ownerId: player.id, holderId: player.id, startedAt: now, endsAt: now + BATTERY_MS };
  miner.nextAt = now + PRODUCE_MS;
  miner.humming = false;
  // be34: a partida com alarme, ouvida até 50 células.
  emitSound(cave, "mineradora-liga", miner.position);
  cave.notices.push({ code: "MINER_ON_OWN", team: player.team }, { code: "MINER_ON_ENEMY", team: enemyOf(player.team) });
  return "placed";
}

// Quem fica no controle agora: o do controle, se segue no círculo; senão o aliado que está há
// mais tempo nele; senão ninguém (começa ou segue o prazo de GRACE_MS).
function holderNow(cave: Cave, miner: Miner, team: Team, holderId: string): CavePlayer | undefined {
  const current = cave.players.get(holderId);
  if (current && miner.inside.has(current.id)) return current;
  const allies = [...cave.players.values()].filter((player) => player.team === team && miner.inside.has(player.id));
  return allies.sort((a, b) => (miner.inside.get(a.id) ?? 0) - (miner.inside.get(b.id) ?? 0))[0];
}

function switchOff(miner: Miner) {
  miner.battery = null;
  miner.humming = false;
}

// Um tick do jogo: quem está no círculo, o controle, o prazo de 3 s, o fim do evento e o som.
// Devolve true se algo mudou (a tela precisa de uma view nova).
export function stepMiner(cave: Cave, now: number): boolean {
  const miner = cave.miner;
  if (!miner) return false;
  miner.lastTick = now;

  const present = new Set<string>();
  for (const player of cave.players.values()) {
    if (!inCircle(miner, player)) continue;
    present.add(player.id);
    if (!miner.inside.has(player.id)) miner.inside.set(player.id, now);
  }
  for (const id of miner.inside.keys()) if (!present.has(id)) miner.inside.delete(id);

  const battery = miner.battery;
  if (!battery) return false;
  const holder = holderNow(cave, miner, battery.team, battery.holderId);
  let changed = false;
  if (holder && holder.id !== battery.holderId) {
    battery.holderId = holder.id;
    cave.notices.push({ code: "MINER_HOLDER", playerId: holder.id });
    changed = true;
  }
  if (holder && battery.graceUntil !== undefined) {
    delete battery.graceUntil;
    changed = true;
  }
  if (!holder && battery.graceUntil === undefined) {
    battery.graceUntil = now + GRACE_MS;
    changed = true;
  }
  const lost = !holder && (now >= (battery.graceUntil ?? Infinity) || now >= battery.endsAt);
  if (lost) {
    switchOff(miner);
    cave.notices.push({ code: "MINER_LOST", team: battery.team });
    return true;
  }
  if (holder && now >= battery.endsAt) {
    holder.industrial += REWARD.industrial;
    holder.points += REWARD.points;
    switchOff(miner);
    cave.notices.push({ code: "MINER_DONE", playerId: holder.id });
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
