import { addExplosion } from "@/app/game/charge";
import { dockPoint, inYard } from "@/app/game/scrap-yard";
import { emitSound } from "@/app/game/sound";
import { SOUND_CATALOG } from "@/app/lib/sound-catalog";
import type { Cave, CavePlayer, MinerHum, MinerView } from "@/app/types/cave";
import type { Team } from "@/app/types/room";
import type { NoticeCode } from "@/app/types/notice";

// A mineradora (be19) com bateria: encaixada no ponto da frente dela, liga por
// BATTERY_MS e produz 1 minério industrial a cada PRODUCE_MS (guarda até
// MINER_CAPACITY). Quem recebe é decidido por prioridade, entre quem está na
// área de ferro-velho (ver `recipientOf`). Lógica pura, sem React.

export const BATTERY_MS = 5 * 60_000;
export const PRODUCE_MS = 5_000;
export const MINER_CAPACITY = 5;
// Até onde o jogador alcança o encaixe da bateria, em células.
export const DOCK_REACH = 1.6;

const enemyOf = (team: Team): Team => (team === "vermelho" ? "azul" : "vermelho");

// Quanto falta para a bateria acabar, arredondado para cima no segundo. A tela conta
// sozinha entre uma view e outra; ao milissegundo, a view mudaria a cada tick e o
// servidor mandaria uma view nova para todos, o tempo todo (pico de CPU no Fly).
export const remainingSeconds = (endsAt: number, now: number) => Math.ceil(Math.max(0, endsAt - now) / 1000) * 1000;

export type PlaceResult = "placed" | "far" | "busy" | "no-miner";

const FAILURE_NOTICE: Record<Exclude<PlaceResult, "placed">, NoticeCode> = {
  far: "BATTERY_FAR",
  busy: "BATTERY_BUSY",
  "no-miner": "BATTERY_NO_MINER",
};

// Encaixa a bateria que o jogador tem na mão. Liga a mineradora, avisa os dois
// times (o inimigo ouve o alarme, sem saber onde) e a bateria some do inventário.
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
  miner.battery = { team: player.team, ownerId: player.id, endsAt: now + BATTERY_MS };
  miner.nextAt = now + PRODUCE_MS;
  miner.stored = 0;
  miner.humming = false;
  // be34: a partida com alarme, ouvida até 50 células.
  emitSound(cave, "mineradora-liga", miner.position);
  cave.notices.push({ code: "MINER_ON_OWN", team: player.team }, { code: "MINER_ON_ENEMY", team: enemyOf(player.team) });
  return "placed";
}

// Quem recebe o minério agora (ou ninguém). Só conta quem está na área, no
// chão. O time que encaixou a bateria tem a preferência: o próprio jogador que
// encaixou, se estiver na área; senão, quem está há mais tempo nela. Se o time
// inimigo tem MAIS jogadores na área, a preferência passa para ele: o primeiro
// inimigo que entrou, depois o segundo, e assim por diante.
export function recipientOf(cave: Cave): CavePlayer | undefined {
  const miner = cave.miner;
  const battery = miner?.battery;
  if (!miner || !battery) return undefined;
  const inArea = [...cave.players.values()].filter((player) => miner.inside.has(player.id));
  const oldestFirst = (players: CavePlayer[]) => [...players].sort((a, b) => (miner.inside.get(a.id) ?? 0) - (miner.inside.get(b.id) ?? 0))[0];
  const own = inArea.filter((player) => player.team === battery.team);
  const enemy = inArea.filter((player) => player.team !== battery.team);
  if (enemy.length > own.length) return oldestFirst(enemy);
  return own.find((player) => player.id === battery.ownerId) ?? oldestFirst(own);
}

// Um tick do jogo: quem está na área, fim da bateria, produção e entrega.
// Devolve true se algo mudou (a tela precisa de uma view nova).
export function stepMiner(cave: Cave, now: number): boolean {
  const miner = cave.miner;
  const yard = cave.map.yard;
  if (!miner || !yard) return false;
  miner.lastTick = now;

  const present = new Set<string>();
  for (const player of cave.players.values()) {
    if (player.dead || player.floor !== 0 || !inYard(yard, player.position.x, player.position.y)) continue;
    present.add(player.id);
    if (!miner.inside.has(player.id)) miner.inside.set(player.id, now);
  }
  for (const id of miner.inside.keys()) if (!present.has(id)) miner.inside.delete(id);

  const battery = miner.battery;
  if (!battery) return false;
  if (now >= battery.endsAt) {
    // A bateria acabou: se autodestrói e a mineradora desliga.
    miner.battery = null;
    miner.stored = 0;
    const dock = dockPoint(miner.position);
    addExplosion(cave, { x: Math.round(dock.x), y: Math.round(dock.y) }, 1);
    cave.notices.push({ code: "MINER_OFF_OWN", team: battery.team });
    return true;
  }
  // be34: o zumbido começa agora: as views precisam levá-lo.
  const humStarts = !miner.humming && now >= battery.endsAt - BATTERY_MS + MINER_HUM_DELAY_MS;
  if (humStarts) miner.humming = true;
  let produced = false;
  while (now >= miner.nextAt) {
    miner.nextAt += PRODUCE_MS;
    miner.stored = Math.min(MINER_CAPACITY, miner.stored + 1);
    produced = true;
  }
  // be29: o clique da máquina a cada minério (um só, mesmo se o servidor atrasou).
  if (produced) emitSound(cave, "clique-mineradora", miner.position);
  const recipient = recipientOf(cave);
  if (!recipient || miner.stored === 0) return humStarts;
  recipient.industrial += miner.stored;
  miner.stored = 0;
  return true;
}

// be34: o zumbido começa quando termina o som de partida (mineradora-liga, ~1,1 s).
export const MINER_HUM_DELAY_MS = 1100;

// Onde está o zumbido da mineradora ligada para `player` (posição relativa, em células), ou nada:
// sem bateria, antes do fim do som de partida ou além do alcance do som.
export function minerHumFor(cave: Cave, player: CavePlayer, now: number): MinerHum | undefined {
  const battery = cave.miner?.battery;
  if (!cave.miner || !battery || now >= battery.endsAt) return undefined;
  if (now < battery.endsAt - BATTERY_MS + MINER_HUM_DELAY_MS) return undefined;
  const dx = cave.miner.position.x - player.exact.x;
  const dy = cave.miner.position.y - player.exact.y;
  if (Math.hypot(dx, dy) >= SOUND_CATALOG["mineradora-ligada"].profile.range) return undefined;
  return { dx: Math.round(dx * 100) / 100, dy: Math.round(dy * 100) / 100 };
}

// O que a tela recebe: a posição e a área, se alguma célula da área está à
// vista (ou no cheat "ver tudo"); e se está ligada e por quanto tempo.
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
  return { x: miner.position.x, y: miner.position.y, area: yard, on: miner.battery !== null, remainingMs: remaining };
}

// Mineradora ligada: de que time é a bateria e quanto falta para ela desligar. Vai para
// todo mundo (o aviso no alto da tela mostra a contagem até para o time inimigo).
export function minerTimer(cave: Cave, now: number): { team: Team; remainingMs: number; totalMs: number } | undefined {
  const battery = cave.miner?.battery;
  if (!battery) return undefined;
  return { team: battery.team, remainingMs: remainingSeconds(battery.endsAt, now), totalMs: BATTERY_MS };
}
