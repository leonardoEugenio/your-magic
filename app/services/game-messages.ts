import type { WebSocket } from "ws";
import {
  AMMO_ERROR_MESSAGES,
  BUILD_ERROR_CODE,
  BUILD_ERROR_MESSAGES,
  WAREHOUSE_ERROR_MESSAGES,
  FORGE_ERROR_MESSAGES,
  SHOP_ERROR_MESSAGES,
  SELL_ERROR_MESSAGES,
  type ClientMessage,
} from "@/app/lib/room-messages";
import type { CaveSession } from "@/app/services/cave-session";
import { send, type ViewSender } from "@/app/services/view-sender";

// A partida de uma sala: a caverna, quem manda as views e se há mira esperando o tique.
export type Game = { cave: CaveSession; views: ViewSender; aimPending: boolean };

// Mensagens do jogo (andar, bater, loja, inventário...) de um jogador que está numa
// partida. As do menu e do lobby ficam em room-socket.ts.
export function handleGameMessage(game: Game, socket: WebSocket, playerId: string, message: ClientMessage): void {
  const { cave, views } = game;
  // Na lápide só dá para renascer (quando o tempo acabar), medir o ping e trocar de time.
  if (message.type === "respawn") {
    if (cave.respawn(playerId)) views.now();
    return;
  }
  const lying = cave.isDead(playerId);
  if (lying && message.type !== "ping" && message.type !== "lobbyTeam") return;
  if (message.type === "move") {
    if (cave.move(playerId, message.dx, message.dy, message.seq)) views.soon();
    return;
  }
  if (message.type === "moveItem") {
    if (cave.moveItem(playerId, message.from, message.to)) views.now();
    return;
  }
  if (message.type === "quickMove") {
    if (cave.quickMove(playerId, message.from)) views.now();
    return;
  }
  if (message.type === "sellItem") {
    const result = cave.sellItem(playerId, message.from);
    if (result === "sold") views.now();
    if (result === "far") send(socket, { type: "error", code: "VENDA_LONGE", message: SELL_ERROR_MESSAGES.VENDA_LONGE });
    if (result === "not-sellable") send(socket, { type: "error", code: "NAO_VENDE", message: SELL_ERROR_MESSAGES.NAO_VENDE });
    return;
  }
  if (message.type === "lootItem") {
    if (cave.lootItem(playerId, message.graveId, message.from, message.to)) views.now();
    return;
  }
  if (message.type === "discardItem") {
    if (cave.discardItem(playerId, message.from)) views.now();
    return;
  }
  if (message.type === "draw") {
    if (cave.draw(playerId, message.on)) views.soon();
    return;
  }
  if (message.type === "scope") {
    if (cave.scope(playerId, message.on)) views.soon();
    return;
  }
  if (message.type === "aim") {
    if (cave.look(playerId, message.angle)) game.aimPending = true;
    return;
  }
  if (message.type === "attack") {
    if (cave.attack(playerId, message.angle, message.special)) views.soon();
    return;
  }
  if (message.type === "selectSlot") {
    if (cave.selectSlot(playerId, message.slot)) views.now();
    return;
  }
  if (message.type === "reload") {
    const result = cave.reload(playerId);
    if (result === "reloaded") views.now();
    if (result === "no-matter") {
      send(socket, { type: "error", code: "SEM_MATERIA", message: AMMO_ERROR_MESSAGES.SEM_MATERIA });
    }
    if (result === "no-industrial") {
      send(socket, { type: "error", code: "SEM_INDUSTRIAL", message: AMMO_ERROR_MESSAGES.SEM_INDUSTRIAL });
    }
    if (result === "no-ammo") {
      send(socket, { type: "error", code: "SEM_MUNICAO", message: AMMO_ERROR_MESSAGES.SEM_MUNICAO });
    }
    return;
  }
  if (message.type === "buyItem") {
    const result = cave.buyItem(playerId, message.item);
    if (result === "bought") views.now();
    if (result === "no-matter") {
      send(socket, { type: "error", code: "MATERIA_INSUFICIENTE", message: SHOP_ERROR_MESSAGES.MATERIA_INSUFICIENTE });
    }
    if (result === "no-industrial") {
      send(socket, { type: "error", code: "INDUSTRIAL_INSUFICIENTE", message: SHOP_ERROR_MESSAGES.INDUSTRIAL_INSUFICIENTE });
    }
    if (result === "no-slot") {
      send(socket, { type: "error", code: "SEM_ESPACO", message: SHOP_ERROR_MESSAGES.SEM_ESPACO });
    }
    if (result === "far") {
      send(socket, { type: "error", code: "LOJA_LONGE", message: SHOP_ERROR_MESSAGES.LOJA_LONGE });
    }
    if (result === "has-warehouse") {
      send(socket, { type: "error", code: "JA_TEM_ARMAZEM", message: SHOP_ERROR_MESSAGES.JA_TEM_ARMAZEM });
    }
    return;
  }
  if (message.type === "cheat") {
    if (cave.setCheat(playerId, message.id, message.on)) views.now();
    return;
  }
  cave.cheatTick(playerId);
  if (message.type === "build") {
    const result = cave.build(playerId, message.item, message.x, message.y, message.direction);
    if (result === "built") views.now();
    const code = BUILD_ERROR_CODE[result];
    if (code) send(socket, { type: "error", code, message: BUILD_ERROR_MESSAGES[code] });
    return;
  }
  if (message.type === "dismantle") {
    if (cave.dismantle(playerId, message.x, message.y) === "dismantled") views.now();
    return;
  }
  if (message.type === "drop") {
    if (cave.drop(playerId)) views.now();
    return;
  }
  if (message.type === "transfer") {
    const result = cave.transfer(playerId, message.resource, message.amount, message.direction);
    if (result === "moved") views.now();
    if (result === "far") send(socket, { type: "error", code: "ARMAZEM_LONGE", message: WAREHOUSE_ERROR_MESSAGES.ARMAZEM_LONGE });
    if (result === "nothing") send(socket, { type: "error", code: "ARMAZEM_SEM_RECURSO", message: WAREHOUSE_ERROR_MESSAGES.ARMAZEM_SEM_RECURSO });
    return;
  }
  if (message.type === "healAlly") {
    if (cave.healAlly(playerId)) views.now();
    return;
  }
  if (message.type === "detonate") {
    // be39: perto da própria torreta, F recarrega ela em vez de detonar o C4.
    const turret = cave.reloadTurret(playerId);
    if (turret === "reloaded") views.now();
    if (turret === "no-ammo") send(socket, { type: "error", code: "SEM_MUNICAO_NO_ARMAZEM", message: AMMO_ERROR_MESSAGES.SEM_MUNICAO_NO_ARMAZEM });
    // be44: sem torreta, F pega a bandeira inimiga ou encaixa a bateria; sem nada disso, detona o C4.
    if (turret === "far" && (cave.interact(playerId) || cave.detonate(playerId))) views.now();
    return;
  }
  if (message.type === "forgeWeapon") {
    void cave.forgeWeapon(playerId, message.prompt).then((reply) => {
      if (!reply.ok) {
        send(socket, { type: "error", code: reply.code, message: FORGE_ERROR_MESSAGES[reply.code], detail: reply.detail });
        return;
      }
      send(socket, { type: "forgeResult", slot: reply.slot, status: reply.status });
      views.now();
    });
    return;
  }
  if (message.type === "cycleSlot") {
    if (cave.cycleSlot(playerId, message.delta)) views.now();
    return;
  }
}
