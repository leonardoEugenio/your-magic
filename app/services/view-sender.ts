import { WebSocket } from "ws";
import { omitUnchangedSight, type ServerMessage } from "@/app/lib/room-messages";
import type { CaveSession } from "@/app/services/cave-session";

// Menor intervalo entre duas rodadas de views (só rede, não mexe nas regras):
// com 10 jogadores andando, cada passo pedia uma view para todos (centenas por
// segundo). Agora os pedidos que chegam juntos viram uma rodada só, no máximo
// uma a cada VIEW_INTERVAL_MS. Pedido com a rede parada sai na hora, sem espera.
export const VIEW_INTERVAL_MS = 33;

export function send(socket: WebSocket, message: ServerMessage) {
  if (socket.readyState === WebSocket.OPEN) socket.send(JSON.stringify(message));
}

// Envia a cada jogador da caverna a própria visão, já recortada pelo servidor,
// e depois os avisos e os sons. A visão do mapa (`sightRows`) só vai quando
// muda (be20), e uma view igual à última enviada não é mandada de novo.
export function createViewSender(sockets: Map<string, WebSocket>, cave: CaveSession) {
  const lastSight = new Map<string, string[]>();
  // Versão da memória do time já enviada a cada jogador: igual, as linhas não vão de novo.
  const lastTeam = new Map<string, number>();
  const lastText = new Map<string, string>();
  let lastRoundAt = -Infinity;
  let timer: ReturnType<typeof setTimeout> | null = null;

  function sendViews() {
    if (timer) clearTimeout(timer);
    timer = null;
    lastRoundAt = performance.now();
    for (const id of cave.playerIds()) {
      const socket = sockets.get(id);
      const view = cave.viewFor(id);
      if (!socket || !view) continue;
      const sameTeam = view.teamVersion !== undefined && lastTeam.get(id) === view.teamVersion;
      const sent = { ...omitUnchangedSight(view, lastSight.get(id)), ...(sameTeam && { teamRows: undefined }) };
      const text = JSON.stringify({ type: "view", view: sent } satisfies ServerMessage);
      if (view.sightRows) lastSight.set(id, view.sightRows);
      if (view.teamVersion !== undefined) lastTeam.set(id, view.teamVersion);
      if (text === lastText.get(id)) continue;
      lastText.set(id, text);
      if (socket.readyState === WebSocket.OPEN) socket.send(text);
    }
    flushNotices();
    flushSounds();
  }

  // be29: cada jogador recebe os sons do mundo que estão ao alcance dele (a fila esvazia uma vez por envio).
  function flushSounds() {
    const events = cave.drainSounds();
    if (events.length === 0) return;
    for (const id of cave.playerIds()) {
      const socket = sockets.get(id);
      const sounds = socket ? cave.soundsFor(id, events) : [];
      if (socket && sounds.length > 0) send(socket, { type: "sounds", sounds });
    }
  }

  // Entrega os avisos da mineradora e da bateria: a um jogador ou ao time todo.
  function flushNotices() {
    for (const { code, team, playerId } of cave.drainNotices()) {
      for (const id of cave.playerIds()) {
        const target = sockets.get(id);
        if (target && (id === playerId || (team !== undefined && cave.teamOf(id) === team))) send(target, { type: "notice", code });
      }
    }
  }

  return {
    // Na hora (ações raras, que podem vir seguidas de um erro para o mesmo jogador).
    now: sendViews,
    // Passos, golpes e o relógio do jogo: juntam-se na próxima rodada.
    soon() {
      if (timer) return;
      const wait = lastRoundAt + VIEW_INTERVAL_MS - performance.now();
      if (wait <= 0) sendViews();
      else timer = setTimeout(sendViews, wait);
    },
    sounds: flushSounds,
    forget(id: string) {
      lastSight.delete(id);
      lastTeam.delete(id);
      lastText.delete(id);
    },
    dispose() {
      if (timer) clearTimeout(timer);
    },
  };
}

export type ViewSender = ReturnType<typeof createViewSender>;
