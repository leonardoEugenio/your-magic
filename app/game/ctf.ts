import { realPlayers } from "@/app/game/dummy";
import { isOpenGround } from "@/app/game/blocks";
import { inRoom } from "@/app/game/house-area";
import { terrainAt } from "@/app/game/structures";
import type { Cave, CavePlayer, VisibleFlag } from "@/app/types/cave";
import { TEAMS, type Team } from "@/app/types/room";
import { countStat } from "@/app/game/roster";
import { resetRound } from "@/app/game/round-reset";

// Pique bandeira. A bandeira de cada time fica no meio da casa dele. Um inimigo pega
// apertando F perto dela (be44: só encostar não pega mais); com ela na mão não usa arma nem item. Soltar (G) joga a
// bandeira meio bloco à frente; morrer derruba ela onde caiu. Caída, ela fica 10 s no
// chão (qualquer inimigo pode pegar de novo) e depois volta sozinha para a casa. Quem
// leva a bandeira inimiga para dentro da própria casa faz o ponto e ela volta para a
// casa do dono (be42); o time que chega à meta da sala (`capturesToWin`) vence. Antes da meta, o ponto
// reinicia a rodada (be57, round-reset.ts).

export const FLAG_DROP_MS = 10_000;
// Tempo da tela de vitória e derrota antes da próxima partida (mapa novo, mesmos times).
export const MATCH_RESTART_MS = 15_000;
// Quem soltou a bandeira só pega de novo depois disto (senão pegaria na hora, parado em cima).
export const FLAG_REPICK_MS = 1000;
// Distância (centro do boneco até a bandeira) para pegar, em células.
const PICKUP_RADIUS = 0.7;
const DROP_DISTANCE = 0.5;

const houseOf = (cave: Cave, team: Team) => cave.houses.find((house) => house.team === team);

function notify(cave: Cave, code: "FLAG_STOLEN" | "FLAG_TAKEN" | "FLAG_RETURNED" | "FLAG_SCORED" | "FLAG_CAPTURED", team: Team) {
  cave.notices.push({ code, team });
}

// Com a bandeira na mão, a mira, a corda do arco e o giro do machado acabam.
function grab(cave: Cave, player: CavePlayer, team: Team) {
  cave.flagStates[team] = { status: "carried", carrierId: player.id };
  player.carrying = team;
  player.aiming = false;
  player.drawingSince = undefined;
  player.spinning = undefined;
  notify(cave, "FLAG_STOLEN", team);
  notify(cave, "FLAG_TAKEN", player.team);
}

// be42: a bandeira de `team` entrou na casa de quem a levava. Ponto; na meta, a partida acaba.
// Antes da meta, as duas bandeiras voltam para casa e a rodada recomeça (be57).
function capture(cave: Cave, carrier: CavePlayer, team: Team, now: number) {
  cave.score[carrier.team] += 1;
  countStat(carrier, "captures");
  if (cave.score[carrier.team] >= cave.capturesToWin) {
    cave.winner = { team: carrier.team, scorer: carrier.username, at: now, position: { ...carrier.exact } };
    return;
  }
  // As duas: quem estivesse com a outra pontuaria na hora ao ser levado para a base.
  for (const each of TEAMS) cave.flagStates[each] = { status: "base" };
  for (const player of cave.players.values()) player.carrying = undefined;
  resetRound(cave);
  notify(cave, "FLAG_SCORED", carrier.team);
  notify(cave, "FLAG_CAPTURED", team);
}

// Bandeira caída onde o boneco está (ou meio bloco à frente, se ali for chão livre).
function drop(cave: Cave, player: CavePlayer, team: Team, now: number, thrown: boolean) {
  const radians = (player.aimAngle * Math.PI) / 180;
  const ahead = { x: player.exact.x + Math.cos(radians) * DROP_DISTANCE, y: player.exact.y + Math.sin(radians) * DROP_DISTANCE };
  const free = isOpenGround(terrainAt(cave, Math.round(ahead.x), Math.round(ahead.y)));
  const at = thrown && free ? ahead : { ...player.exact };
  cave.flagStates[team] = { status: "dropped", at, from: { ...player.exact }, returnAt: now + FLAG_DROP_MS, dropperId: thrown ? player.id : undefined, pickableAt: now + FLAG_REPICK_MS };
  player.carrying = undefined;
}

// Tecla G: solta a bandeira. Devolve true se estava com ela.
export function dropFlag(cave: Cave, player: CavePlayer, now: number): boolean {
  if (!player.carrying || cave.winner) return false;
  drop(cave, player, player.carrying, now, true);
  return true;
}

// be44: a bandeira inimiga que `player` alcança agora (na casa dela ou caída e já liberada para ele), ou
// nada. Vivo, no chão, sem outra bandeira e a no máximo PICKUP_RADIUS dela.
export function flagInReach(cave: Cave, player: CavePlayer, now: number): { team: Team; at: { x: number; y: number } } | undefined {
  if (cave.winner || player.dead || player.carrying || player.floor !== 0) return undefined;
  const team: Team = player.team === "vermelho" ? "azul" : "vermelho";
  const state = cave.flagStates[team];
  if (state.status === "carried") return undefined;
  if (state.status === "dropped" && now < state.pickableAt && state.dropperId === player.id) return undefined;
  const at = state.status === "dropped" ? state.at : cave.map.flags[team];
  return Math.hypot(player.exact.x - at.x, player.exact.y - at.y) <= PICKUP_RADIUS ? { team, at } : undefined;
}

// be44 (tecla F): pega a bandeira inimiga ao alcance. Devolve true se pegou.
export function grabFlag(cave: Cave, player: CavePlayer, now: number): boolean {
  const flag = flagInReach(cave, player, now);
  if (!flag) return false;
  grab(cave, player, flag.team);
  return true;
}

// A cada tique do jogo: derruba (morte), devolve (10 s) e marca o ponto. Devolve true se mudou. Pegar é com F (grabFlag).
export function stepFlags(cave: Cave, now: number): boolean {
  if (cave.winner) return false;
  let changed = false;
  for (const team of TEAMS) {
    // A captura que alcançou a meta encerra a partida: o resto do tique não mexe mais nas bandeiras.
    if (cave.winner) break;
    const state = cave.flagStates[team];
    if (state.status === "carried") {
      const carrier = cave.players.get(state.carrierId);
      if (!carrier || carrier.carrying !== team) {
        cave.flagStates[team] = { status: "base" };
        changed = true;
      } else if (carrier.dead) {
        drop(cave, carrier, team, now, false);
        changed = true;
      } else if (carrier.floor === 0 && houseOf(cave, carrier.team) && inRoom(houseOf(cave, carrier.team)!, carrier.position.x, carrier.position.y)) {
        capture(cave, carrier, team, now);
        changed = true;
      }
      continue;
    }
    if (state.status === "dropped" && now >= state.returnAt) {
      cave.flagStates[team] = { status: "base" };
      notify(cave, "FLAG_RETURNED", team);
      changed = true;
    }
  }
  return changed;
}

// O que cada jogador vê das bandeiras: onde está cada uma (a caída só se estiver à
// vista) e, se a partida acabou, o resultado. `seen` diz se uma célula do mapa está à vista.
// `viewer`: onde está quem vê (a seta aponta dali até a bandeira fora de casa).
export function flagView(cave: Cave, now: number, seen: (x: number, y: number) => boolean, viewer: { x: number; y: number }) {
  const angleTo = (at: { x: number; y: number }) => (Math.atan2(at.y - viewer.y, at.x - viewer.x) * 180) / Math.PI;
  const flagStates: VisibleFlag[] = TEAMS.map((team) => {
    const state = cave.flagStates[team];
    if (state.status === "base") return { team, status: "base" };
    if (state.status === "carried") {
      const carrier = cave.players.get(state.carrierId);
      return { team, status: "carried", carrier: carrier?.username, ...(carrier && { angle: angleTo(carrier.exact) }) };
    }
    const shown = seen(Math.round(state.at.x), Math.round(state.at.y));
    return { team, status: "dropped", angle: angleTo(state.at), ...(shown && { at: state.at, from: state.from, returnMs: Math.max(0, state.returnAt - now), totalMs: FLAG_DROP_MS }) };
  });
  const end = cave.winner;
  const match = end && {
    winner: end.team,
    scorer: end.scorer,
    at: end.position,
    players: realPlayers(cave).map(({ username, team }) => ({ username, team })),
    restartMs: Math.max(0, end.at + MATCH_RESTART_MS - now),
  };
  const score = { ...cave.score, target: cave.capturesToWin };
  return { flagStates, score, ...(match && { match }) };
}
