// be60: chat de texto da partida.
export const CHAT_CHANNELS = ["todos", "equipe"] as const;
export type ChatChannel = (typeof CHAT_CHANNELS)[number];

export const CHAT_MAX_LENGTH = 120;

// Uma mensagem como o servidor a entrega; `team` é o time de quem escreveu.
export type ChatEntry = { from: string; team: "vermelho" | "azul"; channel: ChatChannel; text: string };
