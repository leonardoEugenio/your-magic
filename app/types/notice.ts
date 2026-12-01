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
  // Pique bandeira: roubaram a sua, o seu time pegou a inimiga, a sua voltou para casa.
  "FLAG_STOLEN",
  "FLAG_TAKEN",
  "FLAG_RETURNED",
  // be42: o seu time capturou uma bandeira (ponto) ou o inimigo capturou a sua, sem acabar a partida.
  "FLAG_SCORED",
  "FLAG_CAPTURED",
  // be40: clicou com a poção na mão e a vida já está cheia (nada é gasto).
  "HEALTH_FULL",
] as const;

export type NoticeCode = (typeof NOTICE_CODES)[number];
