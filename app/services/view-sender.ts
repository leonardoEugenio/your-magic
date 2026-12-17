import { WebSocket } from "ws";
import type { ServerMessage } from "@/app/lib/room-messages";
import { encodeFullView, encodeView, newDeltaMemory, type DeltaMemory } from "@/app/lib/view-delta";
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
// e depois os avisos e os sons. Cada tela vai só com o que mudou desde a última
// enviada a ele (view-delta.ts); uma tela igual à anterior não é mandada de novo.
// `inPieces`: o navegador do jogador pediu o formato em pedaços; senão vai a tela inteira (formato antigo).
export function createViewSender(sockets: Map<string, WebSocket>, cave: CaveSession, inPieces: (id: string) => boolean = () => false) {
  const sent = new Map<string, DeltaMemory>();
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
      let memory = sent.get(id);
      if (!memory) sent.set(id, (memory = newDeltaMemory()));
      const text = inPieces(id) ? encodeView(view, memory) : encodeFullView(view, memory);
      if (text !== null && socket.readyState === WebSocket.OPEN) socket.send(text);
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
    for (const { code, team, playerId, balance } of cave.drainNotices()) {
      for (const id of cave.playerIds()) {
        const target = sockets.get(id);
        if (target && (id === playerId || (team !== undefined && cave.teamOf(id) === team))) send(target, { type: "notice", code, balance });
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
      sent.delete(id);
    },
    dispose() {
      if (timer) clearTimeout(timer);
    },
  };
}

export type ViewSender = ReturnType<typeof createViewSender>;
