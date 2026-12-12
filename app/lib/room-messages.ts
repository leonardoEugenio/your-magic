import type { HeardSound } from "@/app/types/sound";
import { z } from "zod";
import { BACKPACK_SIZE, ITEM_AREAS } from "@/app/game/inventory";
import { SLOT_COUNT, type PlayerView } from "@/app/types/cave";
import { CHEAT_IDS } from "@/app/types/cheats";
import { lootRuleSchema } from "@/app/types/loot";
import type { NoticeCode } from "@/app/types/notice";
import { SHOP_ITEM_IDS } from "@/app/types/shop";
import { RESOURCE_IDS, TRANSFER_AMOUNTS, TRANSFER_DIRECTIONS } from "@/app/types/resources";
import { BUILDABLE_TYPES, TEAM_LIMITS, TOWER_DIRECTIONS } from "@/app/types/structure";
import type { BuildResult } from "@/app/game/structures";
import type { SlotStatus } from "@/app/types/weapon";
import { PROMPT_MAX_LENGTH, PROMPT_MIN_LENGTH } from "@/app/lib/weapon-schema";
import { TEAMS, type RoomError } from "@/app/types/room";
import { CHAT_CHANNELS, CHAT_MAX_LENGTH, type ChatEntry } from "@/app/types/chat";
import type { SentView } from "@/app/lib/view-delta";
import { CAPTURE_GOALS, CODE_LENGTH, PASSWORD_MAX, ROOM_NAME_MAX, type LobbyError, type LobbyView, type RoomSummary } from "@/app/game/lobby";

const itemRefSchema =z.object({ area: z.enum(ITEM_AREAS), index: z.number().int().min(0).max(BACKPACK_SIZE - 1) });

export const clientMessageSchema = z.discriminatedUnion("type", [
  // Salas: lista das abertas, criar (pública ou privada com senha), entrar pelo código
  // (ou pela lista), sair, trocar de time no lobby (ou na partida) e o anfitrião começar.
  z.object({ type: z.literal("listRooms") }),
  z.object({ type: z.literal("createRoom"), username: z.string(), name: z.string().max(ROOM_NAME_MAX), isPrivate: z.boolean(), password: z.string().max(PASSWORD_MAX).optional(), capturesToWin: z.union(CAPTURE_GOALS.map((goal) => z.literal(goal)) as [z.ZodLiteral<1>, z.ZodLiteral<3>, z.ZodLiteral<5>]).optional(), lootRule: lootRuleSchema.optional() }),
  z.object({ type: z.literal("joinRoom"), username: z.string(), code: z.string().trim().toUpperCase().length(CODE_LENGTH), password: z.string().max(PASSWORD_MAX).optional() }),
  z.object({ type: z.literal("leaveRoom") }),
  z.object({ type: z.literal("lobbyTeam"), team: z.enum(TEAMS) }),
  z.object({ type: z.literal("startMatch") }),
  // be60: chat da partida, para todos ou só para o time.
  z.object({ type: z.literal("chat"), channel: z.enum(CHAT_CHANNELS), text: z.string().trim().min(1).max(CHAT_MAX_LENGTH) }),
  // Um passo de movimento livre (be15): direção em cada eixo e o número do pedido.
  z.object({ type: z.literal("move"), dx: z.number().int().min(-1).max(1), dy: z.number().int().min(-1).max(1), seq: z.number().int().min(0) }),
  z.object({ type: z.literal("attack"), angle: z.number().finite().min(-180).max(180), special: z.boolean().optional() }),
  // Mira do mouse (be15): só vira o rosto do boneco, para os outros verem.
  z.object({ type: z.literal("aim"), angle: z.number().finite().min(-180).max(180) }),
  // Botão direito com luneta (sniper, pistola, binóculo): começa ou para de mirar.
  z.object({ type: z.literal("scope"), on: z.boolean() }),
  // Inventário (Tab): arrastar um item de um espaço para outro (troca os dois) e o
  // botão direito, que manda o item da mochila para a barra ou da barra para a mochila.
  z.object({ type: z.literal("moveItem"), from: itemRefSchema, to: itemRefSchema }),
  z.object({ type: z.literal("quickMove"), from: itemRefSchema }),
  // be45: arrastar um item para a área "Vender" (perto da própria loja) ou "Jogar fora" (cai no chão, como o G).
  z.object({ type: z.literal("sellItem"), from: itemRefSchema }),
  z.object({ type: z.literal("discardItem"), from: itemRefSchema }),
  // be54: arrastar um item do painel da lápide saqueada (`from`, na lápide) para um espaço do próprio inventário (`to`).
  z.object({ type: z.literal("lootItem"), graveId: z.number().int().min(1), from: itemRefSchema, to: itemRefSchema }),
  // Arco: começa a puxar a corda (o tiro sai no "attack", ao soltar) ou desiste.
  z.object({ type: z.literal("draw"), on: z.boolean() }),
  z.object({ type: z.literal("selectSlot"), slot: z.number().int().min(0).max(SLOT_COUNT - 1) }),
  z.object({ type: z.literal("cycleSlot"), delta: z.union([z.literal(1), z.literal(-1)]) }),
  z.object({ type: z.literal("reload") }),
  // Construção (fase A): tipo da peça e a célula do mapa; desmontar só a célula.
  z.object({ type: z.literal("build"), item: z.enum(BUILDABLE_TYPES), x: z.number().int(), y: z.number().int(), direction: z.enum(TOWER_DIRECTIONS).optional() }),
  z.object({ type: z.literal("dismantle"), x: z.number().int(), y: z.number().int() }),
  // Cheat de teste (só em desenvolvimento): liga ou desliga um deles.
  z.object({ type: z.literal("cheat"), id: z.enum(CHEAT_IDS), on: z.boolean() }),
  // Medição de ping: o servidor devolve o mesmo `t` na hora.
  // be44: `last` = o ping que o navegador já mediu (vai para a tabela de jogadores).
  z.object({ type: z.literal("ping"), t: z.number().finite(), last: z.number().int().min(0).max(60_000).optional() }),
  // Loja (be14): só o id do item vale. Preço e atributos que vierem junto são
  // descartados pelo Zod (objeto sem .strict()): o catálogo é do servidor.
  z.object({ type: z.literal("buyItem"), item: z.enum(SHOP_ITEM_IDS) }),
  // Tecla G: solta a bandeira que está carregando (pique bandeira) ou, sem ela, o item da mão.
  z.object({ type: z.literal("drop") }),
  // Armazém (perto dele): passa um recurso (um, metade ou tudo) do jogador para o armazém ou de volta.
  z.object({ type: z.literal("transfer"), resource: z.enum(RESOURCE_IDS), amount: z.enum(TRANSFER_AMOUNTS), direction: z.enum(TRANSFER_DIRECTIONS) }),
  // Tecla F: detona todos os C4 do jogador.
  z.object({ type: z.literal("detonate") }),
  // be40: tecla F com o convite de cura: cura o aliado ferido colado com a poção da mão.
  z.object({ type: z.literal("healAlly") }),
  // Renascer depois do tempo na lápide.
  z.object({ type: z.literal("respawn") }),
  z.object({
    type: z.literal("forgeWeapon"),
    prompt: z.string().trim().min(PROMPT_MIN_LENGTH).max(PROMPT_MAX_LENGTH),
  }),
]);

export type ClientMessage = z.infer<typeof clientMessageSchema>;

// Erros da forja: barra sem espaço livre, pedido anterior ainda em andamento
// ou IA que falhou (erro, demora, resposta inválida, sem chave).
// CONSTRUCAO_EM_ANDAMENTO: só uma arma em construção por vez (be08).
export type ForgeErrorCode = "SEM_ESPACO" | "FORJA_OCUPADA" | "FORJA_FALHOU" | "CONSTRUCAO_EM_ANDAMENTO";

export const FORGE_ERROR_MESSAGES: Record<ForgeErrorCode, string> = {
  SEM_ESPACO: "Sem espaço livre na barra",
  FORJA_OCUPADA: "Espere a IA terminar a arma anterior",
  FORJA_FALHOU: "Não foi possível criar a arma. Tente de novo.",
  CONSTRUCAO_EM_ANDAMENTO: "Termine a arma em construção primeiro",
};

// Recarga (tecla R) sem o que ela gasta: munição (pistola, shotgun e sniper) ou materiais (arco e C4).
// be39: SEM_MUNICAO_NO_ARMAZEM é a recarga da torreta (tecla F), que tira a munição média do armazém do time.
export type AmmoErrorCode = "SEM_MATERIA" | "SEM_INDUSTRIAL" | "SEM_MUNICAO" | "SEM_MUNICAO_NO_ARMAZEM";

export const AMMO_ERROR_MESSAGES: Record<AmmoErrorCode, string> = {
  SEM_MATERIA: "Sem materiais para a recarga",
  SEM_INDUSTRIAL: "Sem material industrial para a recarga",
  SEM_MUNICAO: "Sem munição para recarregar",
  SEM_MUNICAO_NO_ARMAZEM: "Sem munição média no armazém",
};

// Armazém: longe demais para mexer nele, ou nada do recurso para passar.
export type WarehouseErrorCode = "ARMAZEM_LONGE" | "ARMAZEM_SEM_RECURSO";

export const WAREHOUSE_ERROR_MESSAGES: Record<WarehouseErrorCode, string> = {
  ARMAZEM_LONGE: "Chegue perto do armazém",
  ARMAZEM_SEM_RECURSO: "Não há nada disso para passar",
};

// Compra na loja recusada: saldo menor que o preço ou barra cheia.
export type ShopErrorCode = "MATERIA_INSUFICIENTE" | "INDUSTRIAL_INSUFICIENTE" | "SEM_ESPACO" | "LOJA_LONGE" | "JA_TEM_ARMAZEM";

export const SHOP_ERROR_MESSAGES: Record<ShopErrorCode, string> = {
  MATERIA_INSUFICIENTE: "Materiais insuficientes para comprar",
  INDUSTRIAL_INSUFICIENTE: "Material industrial insuficiente para comprar",
  SEM_ESPACO: FORGE_ERROR_MESSAGES.SEM_ESPACO,
  LOJA_LONGE: "Só dá para comprar na loja da sua casa (aperte F perto dela)",
  JA_TEM_ARMAZEM: "Seu time já tem um armazém",
};

// be45: venda recusada (longe da loja da própria casa, ou arma criada pela IA, que só se joga fora).
export type SellErrorCode = "VENDA_LONGE" | "NAO_VENDE";

export const SELL_ERROR_MESSAGES: Record<SellErrorCode, string> = {
  VENDA_LONGE: "Só dá para vender na loja da sua casa (chegue perto dela)",
  NAO_VENDE: "Arma criada pela IA não pode ser vendida: jogue fora",
};

// Construção recusada (a peça não é colocada nem cobrada).
export type BuildErrorCode = "MATERIA_INSUFICIENTE" | "INDUSTRIAL_INSUFICIENTE" | "FORA_DA_BASE" | "LONGE_DEMAIS" | "CELULA_OCUPADA" | "NO_TELHADO" | "DENTRO_DA_CASA" | "TORRE_ATRAS_DO_MURO" | "SEM_ARMAZEM" | "JA_TEM_ARMAZEM" | "PORTA_BLOQUEADA" | "COMPRE_ARMAZEM" | "LIMITE_DE_PECAS";

export const BUILD_ERROR_MESSAGES: Record<BuildErrorCode, string> = {
  MATERIA_INSUFICIENTE: "Faltam materiais no armazém para construir",
  INDUSTRIAL_INSUFICIENTE: "Falta material industrial no armazém para construir",
  FORA_DA_BASE: "Só dá para construir na área da sua base",
  LONGE_DEMAIS: "Chegue mais perto para construir",
  CELULA_OCUPADA: "Não dá para construir aí",
  NO_TELHADO: "Do telhado não dá para construir",
  DENTRO_DA_CASA: "Não dá para construir dentro da casa",
  TORRE_ATRAS_DO_MURO: "A torre de vigia fica no lugar de um muro, não atrás dele",
  SEM_ARMAZEM: "Sem armazém não dá para construir: compre um na loja da sua casa",
  JA_TEM_ARMAZEM: "Seu time já tem um armazém",
  PORTA_BLOQUEADA: "O armazém não pode tapar a porta nem a bandeira",
  COMPRE_ARMAZEM: "Compre o armazém na loja da sua casa (F perto dela)",
  LIMITE_DE_PECAS: `Seu time chegou ao limite: ${TEAM_LIMITS[0].max} muros e portões e ${TEAM_LIMITS[1].max} torretas`,
};

// Resultado da construção que vira aviso na tela.
export const BUILD_ERROR_CODE: Partial<Record<BuildResult, BuildErrorCode>> = {
  "no-matter": "MATERIA_INSUFICIENTE",
  "no-industrial": "INDUSTRIAL_INSUFICIENTE",
  "out-of-base": "FORA_DA_BASE",
  "too-far": "LONGE_DEMAIS",
  occupied: "CELULA_OCUPADA",
  "on-roof": "NO_TELHADO",
  "in-house": "DENTRO_DA_CASA",
  "behind-wall": "TORRE_ATRAS_DO_MURO",
  "no-warehouse": "SEM_ARMAZEM",
  "has-warehouse": "JA_TEM_ARMAZEM",
  "door-blocked": "PORTA_BLOQUEADA",
  "no-permit": "COMPRE_ARMAZEM",
  limit: "LIMITE_DE_PECAS",
};

export type ServerErrorCode = RoomError | LobbyError | ForgeErrorCode | AmmoErrorCode | ShopErrorCode | SellErrorCode | BuildErrorCode | WarehouseErrorCode | "MENSAGEM_INVALIDA";

export type ServerMessage =
  | { type: "rooms"; rooms: RoomSummary[] }
  | { type: "lobby"; lobby: LobbyView }
  // Saiu da sala (pediu, ou a conexão da sala acabou): volta para a tela inicial.
  | { type: "left" }
  // be60: mensagem de chat (o servidor só a manda a quem pode ler).
  | { type: "chat"; entry: ChatEntry }
  // A tela em pedaços (só o que mudou): o navegador a remonta com decodeView (view-delta.ts).
  | { type: "view"; view: SentView }
  | { type: "pong"; t: number }
  // Aviso da mineradora e da bateria (o texto e o som ficam na tela).
  | { type: "notice"; code: NoticeCode }
  // be29: sons do mundo que o jogador ouve (já filtrados pelo alcance), com a posição relativa a ele.
  | { type: "sounds"; sounds: HeardSound[] }
  | { type: "forgeResult"; slot: number; status: SlotStatus }
  // `detail`: erro da API da IA (só em FORJA_FALHOU), mostrado num toast.
  | { type: "error"; code: ServerErrorCode; message: string; detail?: string };

function sameSight(a: string[], b: string[]) {
  return a === b || (a.length === b.length && a.every((row, y) => row === b[y]));
}

// Servidor (be20): a visão do mapa só vai quando mudou desde a última enviada.
export function omitUnchangedSight(view: PlayerView, lastSent: string[] | undefined): PlayerView {
  if (!view.sightRows || !lastSent || !sameSight(view.sightRows, lastSent)) return view;
  return { ...view, sightRows: undefined };
}

// Tela (be20): view sem a visão do mapa reaproveita a última recebida (e a memória do mapa também).
export function withLastSight(view: PlayerView, lastReceived: string[] | undefined, lastMemory?: string[]): PlayerView {
  const sight = view.sightRows || !lastReceived ? view : { ...view, sightRows: lastReceived };
  return sight.memoryRows || !lastMemory || view.memoryVersion === undefined ? sight : { ...sight, memoryRows: lastMemory };
}

export function parseClientMessage(raw: string): ClientMessage | null {
  try {
    const result = clientMessageSchema.safeParse(JSON.parse(raw));
    return result.success ? result.data : null;
  } catch {
    return null;
  }
}
