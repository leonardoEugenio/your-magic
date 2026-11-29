import type { PlayerView, Position } from "@/app/types/cave";
import { sendMessage, type TestClient } from "@/test-utils/ws-client";

// Semente 42 com a casa inicial (fase B): o vermelho nasce dentro da casa 7 × 7
// em volta da bandeira (5, 30); a porta fica em (8, 30) e o quintal, sem nada
// para quebrar, vai até x = 18. A primeira parede quebrável da linha da porta
// é (19, 30).
export const DOOR_ROW = 30;
export const YARD_WALL: Position = { x: 19, y: DOOR_ROW };
export const BEFORE_YARD_WALL: Position = { x: 18, y: DOOR_ROW };

let seq = 0;

// Um passo do movimento livre (1/4 de célula, ou parado com 0, 0): devolve a
// view que o servidor mandou depois de processar este passo.
export async function step(client: TestClient, dx: number, dy: number): Promise<PlayerView> {
  const mine = ++seq;
  sendMessage(client, { type: "move", dx, dy, seq: mine });
  return client.viewWhere((view) => (view.inputSeq ?? 0) >= mine);
}

// Célula do mapa na janela da view (undefined se estiver fora dela).
export const cellIn = (view: PlayerView, { x, y }: Position) => view.rows[y - view.origin.y]?.[x - view.origin.x];

async function walkAxis(client: TestClient, axis: "x" | "y", target: number): Promise<PlayerView> {
  let view = await step(client, 0, 0);
  for (let guard = 0; guard < 400; guard++) {
    const delta = target - view.selfAt![axis];
    if (Math.abs(delta) < 0.01) return view;
    view = await step(client, axis === "x" ? Math.sign(delta) : 0, axis === "y" ? Math.sign(delta) : 0);
  }
  throw new Error(`não chegou em ${axis} = ${target}`);
}

// Anda da casa até `target` passando pela porta: desce (ou sobe) até a linha
// da porta, segue nela até a coluna e então vai até a linha de `target`.
export async function walkTo(client: TestClient, target: Position): Promise<PlayerView> {
  await walkAxis(client, "y", DOOR_ROW);
  await walkAxis(client, "x", target.x);
  return walkAxis(client, "y", target.y);
}

// Encostado na parede à direita, soca até ela abrir (a parede comum leva 2
// socos, o minério e o bloco escuro levam mais) e anda para a célula aberta.
// Repete `count` vezes.
export async function digRight(client: TestClient, count: number): Promise<PlayerView> {
  let view = await step(client, 0, 0);
  for (let wall = 0; wall < count; wall++) {
    const ahead = { x: Math.round(view.selfAt!.x) + 1, y: Math.round(view.selfAt!.y) };
    for (let hit = 0; hit < 10 && cellIn(view, ahead) !== "."; hit++) {
      sendMessage(client, { type: "attack", angle: 0 });
      view = await client.viewWhere(() => true);
    }
    view = await walkAxis(client, "x", ahead.x);
  }
  return view;
}

// Sai da casa e cava a partir do fim do quintal até juntar `points` pontos de
// matéria (1 por parede). Devolve a última view, já com os pontos.
export async function earnPoints(client: TestClient, points: number): Promise<PlayerView> {
  let view = await walkTo(client, BEFORE_YARD_WALL);
  while (view.points < points) view = await digRight(client, 1);
  return view;
}

// Continua cavando para a direita de onde está até ter `points` pontos.
export async function digUntil(client: TestClient, points: number): Promise<PlayerView> {
  let view = await step(client, 0, 0);
  while (view.points < points) view = await digRight(client, 1);
  return view;
}
