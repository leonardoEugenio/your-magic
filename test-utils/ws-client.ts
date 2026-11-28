import { WebSocket } from "ws";
import type { ServerMessage } from "@/app/lib/room-messages";
import type { PlayerView } from "@/app/types/cave";

// Cliente WebSocket para testes de integração: guarda as mensagens recebidas
// e deixa o teste esperar pela próxima de um tipo.
export type TestClient = {
  socket: WebSocket;
  next: (type: ServerMessage["type"]) => Promise<ServerMessage>;
  // Espera uma view que satisfaça o teste, descartando as anteriores.
  viewWhere: (accept: (view: PlayerView) => boolean) => Promise<PlayerView>;
};

const WAIT_TIMEOUT_MS = 2000;

export async function connectTestClient(url: string, opened: WebSocket[]): Promise<TestClient> {
  const socket = new WebSocket(url);
  opened.push(socket);
  const inbox: ServerMessage[] = [];
  socket.on("message", (data) => inbox.push(JSON.parse(String(data))));
  await new Promise((resolve) => socket.on("open", resolve));

  const next = (type: ServerMessage["type"]) =>
    new Promise<ServerMessage>((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error(`sem mensagem ${type}`)), WAIT_TIMEOUT_MS);
      const poll = setInterval(() => {
        const index = inbox.findIndex((message) => message.type === type);
        if (index < 0) return;
        clearInterval(poll);
        clearTimeout(timer);
        resolve(inbox.splice(index, 1)[0]);
      }, 10);
    });

  const viewWhere = async (accept: (view: PlayerView) => boolean) => {
    for (;;) {
      const message = await next("view");
      if (message.type === "view" && accept(message.view)) return message.view;
    }
  };
  return { socket, next, viewWhere };
}

export function sendMessage(client: TestClient, message: object) {
  client.socket.send(JSON.stringify(message));
}
