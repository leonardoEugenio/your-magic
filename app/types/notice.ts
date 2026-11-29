// Avisos do servidor para os jogadores (mineradora e bateria). O servidor só
// manda o código; o texto e o som ficam na tela (app/lib/notice-info.ts).

export const NOTICE_CODES = [
  "MINER_ON_ENEMY",
  "MINER_ON_OWN",
  "MINER_OFF_OWN",
  "BATTERY_FAR",
  "BATTERY_BUSY",
  "BATTERY_NO_MINER",
] as const;

export type NoticeCode = (typeof NOTICE_CODES)[number];
