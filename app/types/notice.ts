// Avisos do servidor para os jogadores (mineradora, bateria e chão cheio). O servidor só
// manda o código; o texto e o som ficam na tela (app/lib/notice-info.ts).

export const NOTICE_CODES = [
  "MINER_ON_ENEMY",
  "MINER_ON_OWN",
  "MINER_OFF_OWN",
  "BATTERY_FAR",
  "BATTERY_BUSY",
  "BATTERY_NO_MINER",
  "GROUND_FULL",
  "CELL_FULL",
] as const;

export type NoticeCode = (typeof NOTICE_CODES)[number];
